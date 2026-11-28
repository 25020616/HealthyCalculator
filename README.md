# HealthyCalculator

Máy tính dinh dưỡng theo khẩu phần, nhật ký calories theo ngày, ước tính calories duy trì (BMR/TDEE) và khối lượng công thức gia đình. Mã nguồn mở theo giấy phép MIT tại [github.com/25020616/HealthyCalculator](https://github.com/25020616/HealthyCalculator) · Web: [healthycalculator.giahuydevtrai.online](https://healthycalculator.giahuydevtrai.online/). Giao diện bằng React, TypeScript, Vite, Tailwind và Motion. Công thức riêng và nhật ký khẩu phần lưu trong trình duyệt.

## Chạy trên máy

Với Node.js 22.12 trở lên, chạy `npm ci` và `npm run dev`. Dùng `npm run build` để kiểm tra TypeScript và tạo thư mục tĩnh `dist/`.

## Dữ liệu

Kho thực phẩm tải từ `public/usda-catalog.json`, một bản trích xuất từ ba bộ dữ liệu USDA FoodData Central. Các bộ gồm SR Legacy (04/2018), FNDDS (2021–2023) và Foundation Foods (10/2026). Mỗi dòng giữ tên gốc, mã hồ sơ USDA và các giá trị trên 100 g. Tìm kiếm hỗ trợ tên gốc tiếng Anh, từ đồng nghĩa tiếng Việt, truy vấn có số lượng như `1 quả trứng gà luộc`, chữ viết liền và lỗi gõ nhẹ.

Chạy `python scripts/import_usda_catalog.py` để tạo lại kho từ ba bản tải chính thức. FNDDS dùng món ăn ghi nhận trong khảo sát tại Mỹ. Các món cùng tên có thể khác thành phần theo công thức.

Giá trị thiếu hiển thị bằng dấu —. Nếu một nguyên liệu thiếu số liệu cho một chất, giá trị chất đó trong cả công thức cũng để trống. Công thức ước tính dinh dưỡng theo tổng nguyên liệu, chia cho khối lượng thành phẩm thực tế. Hiệu chỉnh theo khối lượng chưa tính hao hụt dưỡng chất hay phần bỏ đi trong chế biến.

Mẫu ruốc ức gà gồm 300 g ức gà đã nướng cho 100 g thành phẩm để minh họa cách tính. Đây là tỷ lệ ví dụ. Nguồn nghiên cứu và hướng dẫn về bữa ăn có trong mục **Nguồn & hướng dẫn**.

## Nhật ký

Trong máy tính khẩu phần, bấm **Thêm món**, chọn món và nhập khối lượng. Chọn ngày ăn rồi bấm **Lưu khẩu phần** để ghi các món thành một mục. Mở mục này trong nhật ký để xem lại thành phần tại thời điểm lưu. Biểu đồ trang **Tổng quan** hiển thị lịch sử calories theo từng ngày trong 7, 30 hoặc 90 ngày.

Thẻ đầu tiên hiển thị tổng kcal của tất cả món đã lưu vào ngày đang chọn. Các thẻ thành phần và biểu đồ cũng tổng hợp số liệu theo ngày. Dùng nút ba chấm hoặc **Xem kcal từng món** trên thẻ đầu để xem từng khẩu phần hoặc từng món, gồm kcal và thành phần đã lưu. Món trong bản ghi cũ có thể được ước tính lại nếu tên khớp duy nhất với thực phẩm hoặc công thức hiện có.

Trang **Tổng quan** có thêm mục **Calories cần đủ mỗi ngày** (tính BMR và mức duy trì TDEE theo công thức Mifflin-St Jeor cho người từ 18 tuổi trở lên) để đối chiếu nhanh với tổng kcal đã ghi trong ngày, cùng các nút chọn nhanh khối lượng và xem trước dinh dưỡng khi thêm món.

## Ngôn ngữ và lưu trữ

Giao diện hỗ trợ tiếng Việt, Anh, Nhật và Hàn. Trong chế độ tiếng Việt, kho ưu tiên tên đã dịch. Tên gốc USDA đi kèm để đối chiếu, và các bản dịch một phần hoặc mục chưa dịch có ghi chú riêng. Tên công thức do người dùng nhập được giữ nguyên.

Trang **Dữ liệu của tôi** xuất hoặc nhập khẩu phần, công thức và nhật ký từ tệp JSON. Nhập dữ liệu gộp theo mã từng mục, dùng phiên bản trong tệp khi trùng mã. Người dùng có thể chuyển thiết bị bằng tệp mà không cần tài khoản.

Đăng nhập và sao lưu qua tài khoản cần dự án Firebase. Bật **Authentication → Email/Password**, cho phép tên miền trang web trong **Authorized domains**, tạo Firestore ở chế độ production và xuất bản `firestore.rules`. Chép `public/healthy-account-config.example.json` thành `public/healthy-account-config.json` (tệp này nằm trong `.gitignore`, không đưa lên git) cho bản chạy máy cá nhân, hoặc lưu JSON vào GitHub Actions secret `HEALTHY_ACCOUNT_CONFIG` khi triển khai bằng `.github/workflows/pages.yml`. Luôn giới hạn HTTP referrer và API trong Google Cloud Console. App vẫn hỗ trợ đầy đủ xuất/nhập tệp khi chưa cấu hình tài khoản. [Cấu hình Firebase Auth](https://firebase.google.com/docs/auth/web/password-auth) · [Quy tắc Firestore](https://firebase.google.com/docs/firestore/security/rules-conditions)
