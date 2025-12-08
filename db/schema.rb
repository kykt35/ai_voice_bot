# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2025_12_05_010105) do
  create_table "conversations", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.integer "shop_id", null: false
    t.datetime "updated_at", null: false
    t.string "user_identifier"
    t.index ["shop_id"], name: "index_conversations_on_shop_id"
  end

  create_table "faqs", force: :cascade do |t|
    t.text "answer", null: false
    t.string "category"
    t.datetime "created_at", null: false
    t.text "question", null: false
    t.integer "shop_id", null: false
    t.datetime "updated_at", null: false
    t.index ["shop_id"], name: "index_faqs_on_shop_id"
  end

  create_table "messages", force: :cascade do |t|
    t.text "content", null: false
    t.integer "conversation_id", null: false
    t.datetime "created_at", null: false
    t.integer "role", default: 0, null: false
    t.datetime "updated_at", null: false
    t.index ["conversation_id"], name: "index_messages_on_conversation_id"
  end

  create_table "products", force: :cascade do |t|
    t.string "category"
    t.datetime "created_at", null: false
    t.text "description"
    t.string "name", null: false
    t.integer "price", null: false
    t.integer "shop_id", null: false
    t.integer "stock", default: 0, null: false
    t.datetime "updated_at", null: false
    t.index ["shop_id"], name: "index_products_on_shop_id"
  end

  create_table "shops", force: :cascade do |t|
    t.string "code"
    t.datetime "created_at", null: false
    t.string "name", null: false
    t.datetime "updated_at", null: false
  end

  add_foreign_key "conversations", "shops"
  add_foreign_key "faqs", "shops"
  add_foreign_key "messages", "conversations"
  add_foreign_key "products", "shops"
end
