class CreateProducts < ActiveRecord::Migration[7.1]
  def change
    create_table :products do |t|
      t.references :shop, null: false, foreign_key: true
      t.string :name, null: false
      t.text :description
      t.integer :price, null: false
      t.string :category
      t.integer :stock, default: 0, null: false

      t.timestamps
    end
  end
end
