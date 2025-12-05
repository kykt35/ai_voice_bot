# デフォルトのショップを1件作成
shop = Shop.find_or_create_by!(name: "デモショップ") do |s|
  s.code = "default"
end

puts "Seeded shop: #{shop.id} - #{shop.name}"
