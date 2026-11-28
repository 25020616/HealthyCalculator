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

Trong máy tính khẩu phần, bấm **Thêm món**, chọn món và nhập khối lượng. Chọn ngày ăn rồi bấm **Lưu khẩu phần** để ghi các món thành một mục. Mở mục này trong nhật ký để xem lại thành phần tại thời điểm lưu. Biểu đồ trang **Tổng quan** đếm số mục đã lưu từng ngày trong 7, 30 hoặc 90 ngày.

Các thẻ và biểu đồ thành phần trong ngày tổng hợp các khẩu phần đã ghi trong nhật ký vào ngày đang chọn. Món lên kế hoạch chỉ xuất hiện trong kế hoạch. Để xem năng lượng, mở một khẩu phần riêng hoặc xem phần đang soạn trong máy tính.

**Khẩu phần ăn hằng ngày bạn chọn** là danh sách riêng theo ngày và bữa. Danh sách nhận thực phẩm và công thức tự lưu. Số gram có thể để trống.

## Ngôn ngữ và lưu trữ

Giao diện hỗ trợ tiếng Việt, Anh, Nhật và Hàn. Tên gốc trong dữ liệu USDA và nội dung người dùng nhập được giữ nguyên, với nhãn đã dịch cho thực phẩm phổ biến.

Trang **Dữ liệu của tôi** xuất hoặc nhập khẩu phần, công thức và nhật ký từ tệp JSON. Nhập dữ liệu gộp theo mã từng mục, dùng phiên bản trong tệp khi trùng mã. Người dùng có thể chuyển thiết bị bằng tệp mà không cần tài khoản.

Đăng nhập và sao lưu qua tài khoản cần dự án Firebase. Bật **Authentication → Email/Password**, cho phép tên miền trang web trong **Authorized domains**, tạo Firestore ở chế độ production và xuất bản `firestore.rules`. Đăng ký một ứng dụng Web, chép các trường cấu hình SDK `apiKey`, `authDomain`, `projectId` và `appId` vào `public/healthy-account-config.json`, rồi xây dựng lại. Tệp này chỉ chứa cấu hình Web công khai. Firebase Admin hoặc khóa riêng không được đưa vào thư mục công khai. App hỗ trợ xuất tệp khi chưa có cấu hình. [Cấu hình Firebase Auth](https://firebase.google.com/docs/auth/web/password-auth) · [Quy tắc Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions)
