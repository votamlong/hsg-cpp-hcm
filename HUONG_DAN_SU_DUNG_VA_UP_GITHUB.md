# Hệ thống Ôn luyện C++ HSG THCS TP.HCM — Chuẩn Chấm Themis

Hệ thống website tự học C++ cho đội tuyển HSG Tin học THCS TP.HCM (mục tiêu **Giải Ba cấp Thành phố ≥ 12/20 điểm**), gồm đầy đủ:
- **8 chuyên đề lý thuyết trực quan** kèm mô phỏng tương tác (Big-O 10⁸, Sàng Eratosthenes, Prefix Sum, Binary Search, Cửa sổ trượt), code mẫu chuẩn Themis (`freopen`), bẫy phòng thi và Mini-Quiz kiểm tra hiểu bài.
- **Phòng luyện Đọc Đề → Nhận Diện Kiểu dữ liệu, CTDL & Thuật toán** (12 bài giải phẫu 4 bước + Bảng tra cứu tư duy đọc đề).
- **Máy chấm C++17 chuẩn Themis** (15 bài tập chia 3 Subtask, 8 test/bài, hỗ trợ cả `freopen("TENBAI.INP","r",stdin)` / `TENBAI.OUT` lẫn `cin/cout`, hiển thị AC/WA/TLE/RTE/CE, thời gian chạy từng test và giải thích lỗi biên dịch tiếng Việt).
- **3 Bộ Đề Thi Thử chuẩn TP.HCM** (20.0 điểm / 120 phút, xếp loại dự kiến Giải Ba / Nhì / Nhất).
- **Tài khoản Học sinh & Góc Giáo viên**: theo dõi tiến độ, lịch sử nộp bài, xuất/nhập file báo cáo tiến độ `.json`.

---

## 1. Cách chạy ngay trên máy tính (PC / Phòng máy — Chấm Themis bằng `g++` cục bộ)

1. Mở thư mục dự án và **nhấp đúp file `CHAY_TREN_PC.bat`**.
2. Hệ thống sẽ tự nhận trình biên dịch `g++` (Dev-C++ MinGW64 / Code::Blocks / MinGW), bật máy chủ Themis cục bộ và mở trình duyệt tại **`http://localhost:3001`**.
3. Tài khoản mặc định để thầy/cô trải nghiệm ngay:
   - **Giáo viên**: `giaovien` / `hsg2026`
   - **Học sinh mẫu**: `minhanh` / `123456` (hoặc học sinh tự bấm **Đăng ký tài khoản mới**).

---

## 2. Cách đưa lên GitHub Pages chạy Online 24/7 (Miễn phí)

Dự án đã cấu hình sẵn `vite.config.js` (`base: './'`) và GitHub Actions (`.github/workflows/deploy.yml`). Khi chạy trên GitHub Pages, hệ thống tự động chuyển sang **Cloud Themis (GCC 13.2 trực tuyến)** — học sinh vẫn nộp bài dùng `freopen(".INP"/".OUT")` và chấm 8 test bình thường!

### Các bước up lên GitHub:
1. Tạo một Repository mới trên GitHub (ví dụ `hsg-cpp-hcm`, chọn **Public**).
2. Tải toàn bộ thư mục dự án lên Repository đó (nhánh `main`) — bỏ qua thư mục `node_modules` và `dist` (nếu dùng Git thì đã có `.gitignore`).
3. Trên GitHub, vào **Settings → Pages → Build and deployment → Source** chọn **GitHub Actions**.
4. Chờ khoảng 1–2 phút trong tab **Actions** báo xanh lá là có ngay đường link `https://<ten-github-cua-thay>.github.io/hsg-cpp-hcm/` gửi cho học sinh tự học ở nhà!

### Theo dõi tiến độ học sinh khi dùng GitHub Pages:
- Cuối mỗi tuần, học sinh bấm nút **"Xuất file báo cáo tiến độ (.json) gửi Thầy/Cô"** ở trang Tổng quan rồi gửi vào nhóm Zalo / Google Classroom.
- Thầy/cô đăng nhập tài khoản **Giáo viên** → vào tab **Quản lý lớp (GV)** → bấm **"Nhập file báo cáo (.json) của HS"** và chọn cùng lúc tất cả file của học sinh để xem bảng tổng hợp cả đội tuyển!
