# HealthyCalculator

Máy tính dinh dưỡng theo khẩu phần và khối lượng công thức gia đình. Giao diện bằng React, TypeScript, Vite, Tailwind và Motion. Công thức riêng và nhật ký khẩu phần lưu trong trình duyệt.

## Chạy trên máy

Với Node.js 22.12 trở lên, chạy `npm ci` và `npm run dev`. Dùng `npm run build` để kiểm tra TypeScript và tạo thư mục tĩnh `dist/`.

## Dữ liệu

Mỗi mẫu thực phẩm trong `src/nutrition.ts` có mã hồ sơ USDA FoodData Central SR Legacy và định lượng trên 100 g phần ăn được. Công thức ước tính dinh dưỡng theo tổng nguyên liệu, chia cho khối lượng thành phẩm thực tế. Hiệu chỉnh theo khối lượng chưa tính hao hụt dưỡng chất hay phần bỏ đi trong chế biến.

Mẫu ruốc ức gà gồm 300 g ức gà đã nướng cho 100 g thành phẩm để minh họa cách tính. Đây là tỷ lệ ví dụ. Nguồn nghiên cứu và hướng dẫn về bữa ăn có trong mục **Nguồn & hướng dẫn**.

## Nhật ký

Chọn món và khối lượng, sau đó bấm **Lưu khẩu phần** và chọn ngày. Biểu đồ trang **Tổng quan** đếm số mục đã lưu từng ngày trong 7, 30 hoặc 90 ngày. Năng lượng và thành phần dinh dưỡng hiển thị khi tính từng khẩu phần.
