// 6 Bộ Đề Thi Thử chuẩn cấu trúc HSG Tin học THCS TP.HCM (Tổng 20.0 điểm / 120 phút mỗi đề)
// Mục tiêu Giải Ba TP.HCM: >= 12.0 / 20.0 điểm | Giải Nhì: >= 16.0đ | Giải Nhất: >= 18.0đ

export const MOCK_EXAMS = [
  {
    id: 'EXAM1',
    title: 'Đề Thi Thử Số 1 — Nền Tảng Vững Chắc Giải Ba TP.HCM',
    subtitle: 'Bám sát cấu trúc Sở GD&ĐT TP.HCM: Số học O(1) + Mảng cộng dồn 1D + Tham lam xếp lịch',
    level: 'Mục tiêu Giải Ba',
    durationMinutes: 120,
    totalPoints: 20,
    targetThirdPrize: 12,
    problemIds: ['TONGCHIA', 'TONGDOAN', 'XEPPHONG'],
    strategyTip:
      'Ăn trọn Bài 1 TONGCHIA (6.0đ) trong 20 phút + Bài 2 TONGDOAN (7.0đ) trong 30 phút -> em có ngay 13.0/20đ (vượt mốc Giải Ba!). Thời gian còn lại chinh phục Bài 3 XEPPHONG để vươn Giải Nhì!',
  },
  {
    id: 'EXAM2',
    title: 'Đề Thi Thử Số 2 — Đặc Sản Tư Duy TP.HCM (Có Trạm Cảm Biến)',
    subtitle: 'Xâu chuẩn hóa Palindrome + Cửa sổ trượt O(N) + Nhị phân trên đáp án (cảm hứng TRAMCB HCM)',
    level: 'Chuẩn Đề TP.HCM',
    durationMinutes: 120,
    totalPoints: 20,
    targetThirdPrize: 12,
    problemIds: ['DOIXUNG', 'DAYCON', 'TRAMCB'],
    strategyTip:
      'Chú ý bẫy `getline` ở Bài 1 DOIXUNG (6.0đ), dùng Cửa sổ trượt O(N) ở Bài 2 DAYCON (7.0đ) và kết hợp Sort + Nhị phân trên bán kính R + Tham lam cho Bài 3 TRAMCB (7.0đ).',
  },
  {
    id: 'EXAM3',
    title: 'Đề Thi Thử Số 3 — Sàng Nguyên Tố, Map & Quy Hoạch Động 1D',
    subtitle: 'Sàng Eratosthenes + Đếm cặp Map/Binary Search + DP 1D bậc thang chia dư 10⁹+7',
    level: 'Giải Ba → Giải Nhì',
    durationMinutes: 120,
    totalPoints: 20,
    targetThirdPrize: 12,
    problemIds: ['SNTDOAN', 'DEMCAP', 'BACTHANG'],
    strategyTip:
      'Bài 1 SNTDOAN nhớ kết hợp Sàng + Prefix Sum; Bài 2 DEMCAP dùng `long long` cho biến đếm cặp; Bài 3 BACTHANG nếu bí DP thì code đệ quy ăn Subtask 1 rồi tối ưu mảng `dp[i]`!',
  },
  {
    id: 'EXAM4',
    title: 'Đề Thi Thử Số 4 — Ước Số, Bảng Cộng Dồn 2D & Ghép Thuyền',
    subtitle: 'Đếm/Tổng ước O(√N) + Mảng cộng dồn 2D Bù trừ + Tham lam Hai con trỏ ngược chiều',
    level: 'Giải Ba → Giải Nhì',
    durationMinutes: 120,
    totalPoints: 20,
    targetThirdPrize: 12,
    problemIds: ['DEMUOC', 'MANG2D', 'CHIANHOM'],
    strategyTip:
      'Bài 1 DEMUOC chú ý không đếm trùng số chính phương (`i * i == n`); Bài 2 MANG2D dùng đúng công thức bù trừ `+ P[x1-1][y1-1]`; Bài 3 CHIANHOM sort rồi ghép nhẹ nhất + nặng nhất!',
  },
  {
    id: 'EXAM5',
    title: 'Đề Thi Thử Số 5 — Lũy Thừa Nhị Phân & Bộ Đôi Quy Hoạch Động',
    subtitle: 'Lũy thừa nhanh O(log B) + Thuật toán Kadane (có số âm) + DP 2D Đường đi trên lưới',
    level: 'Mục tiêu Giải Nhì',
    durationMinutes: 120,
    totalPoints: 20,
    targetThirdPrize: 12,
    problemIds: ['LUYTHUA', 'KADANE', 'DUONGDI'],
    strategyTip:
      'Bài 1 LUYTHUA nhớ `a %= MOD` trước vòng lặp; Bài 2 KADANE cẩn thận test toàn số âm (khởi tạo `ans = a[0]`); Bài 3 DUONGDI khởi tạo biên `-∞` khi bảng có ô âm!',
  },
  {
    id: 'EXAM6',
    title: 'Đề Thi Thử Số 6 — Tổng Hợp Chuyên Tin: STL Heap, Cái Túi & BFS',
    subtitle: 'Số lớn String + Nối dây Min-Heap (priority_queue) + Loang BFS tìm đường ngắn nhất mê cung',
    level: 'Giải Nhì → Chuyên Tin',
    durationMinutes: 120,
    totalPoints: 20,
    targetThirdPrize: 12,
    problemIds: ['SOLON', 'HANGDOI', 'LOANGBFS'],
    strategyTip:
      'Bài 1 SOLON ăn trọn 6đ trong 10 phút bằng `string`; Bài 2 HANGDOI dùng Min-Heap (`greater<long long>`); Bài 3 LOANGBFS nhớ đánh dấu `dist` NGAY LÚC đẩy vào `queue`!',
  },
];
