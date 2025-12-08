class CreateConversations < ActiveRecord::Migration[7.1]
  def change
    create_table :conversations do |t|
      t.references :shop, null: false, foreign_key: true
      t.string :user_identifier

      t.timestamps
    end
  end
end
