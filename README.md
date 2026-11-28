# HealthyCalculator

Máy tính dinh dưỡng theo khẩu phần và khối lượng công thức gia đình. Giao diện bằng React, TypeScript, Vite, Tailwind và Motion. Công thức riêng và nhật ký khẩu phần lưu trong trình duyệt.

## Chạy trên máy

Với Node.js 22.12 trở lên, chạy `npm ci` và `npm run dev`. Dùng `npm run build` để kiểm tra TypeScript và tạo thư mục tĩnh `dist/`.

## Dữ liệu

Kho thực phẩm tải từ `public/usda-catalog.json`, một bản trích xuất từ ba bộ dữ liệu USDA FoodData Central. Các bộ gồm SR Legacy (04/2018), FNDDS (2021–2023) và Foundation Foods (10/2026). Mỗi dòng giữ tên gốc, mã hồ sơ USDA và các giá trị trên 100 g. Tìm kiếm hỗ trợ tên gốc tiếng Anh và từ khóa tiếng Việt cho các món hoặc nguyên liệu thông dụng.

Chạy `python scripts/import_usda_catalog.py` để tạo lại kho từ ba bản tải chính thức. FNDDS dùng món ăn ghi nhận trong khảo sát tại Mỹ. Các món cùng tên có thể khác thành phần theo công thức.

Giá trị thiếu hiển thị bằng dấu —. Nếu một nguyên liệu thiếu số liệu cho một chất, giá trị chất đó trong cả công thức cũng để trống. Công thức ước tính dinh dưỡng theo tổng nguyên liệu, chia cho khối lượng thành phẩm thực tế. Hiệu chỉnh theo khối lượng chưa tính hao hụt dưỡng chất hay phần bỏ đi trong chế biến.

Mẫu ruốc ức gà gồm 300 g ức gà đã nướng cho 100 g thành phẩm để minh họa cách tính. Đây là tỷ lệ ví dụ. Nguồn nghiên cứu và hướng dẫn về bữa ăn có trong mục **Nguồn & hướng dẫn**.

## Nhật ký

Chọn món và khối lượng, sau đó bấm **Lưu khẩu phần** và chọn ngày. Biểu đồ trang **Tổng quan** đếm số mục đã lưu từng ngày trong 7, 30 hoặc 90 ngày. Năng lượng và thành phần dinh dưỡng hiển thị khi tính từng khẩu phần.
