# Solar Calculator VN — Release Package

Bộ công cụ phân tích đầu tư điện mặt trời cho hộ gia đình (1 pha) và doanh nghiệp (3 pha) theo biểu giá EVN 2025.

## Danh sách files trong gói

| File | Mô tả | Kích thước |
|---|---|---|
| `index.html` | Trang chủ — landing page | 21 KB |
| `1pha.html` | Calculator điện 1 pha sinh hoạt (hộ gia đình) | 185 KB |
| `3pha.html` | Calculator điện 3 pha KD/SX (doanh nghiệp) | 195 KB |
| `engine.js` | Logic tính toán chung (sizing, savings, NPV, IRR, EVN tier) | 175 KB |
| `style.css` | CSS toàn bộ giao diện | 156 KB |
| `analytics.js` | Google Analytics + Microsoft Clarity integration | 11 KB |
| `onboarding.js` | Quick guide modal cho người dùng mới | 19 KB |

**Tổng dung lượng**: 760 KB

## Cách deploy

### Option 1 — Host tĩnh (đơn giản nhất)
Upload tất cả 7 files vào root của domain. Không cần backend server.

Ví dụ deploy lên:
- **Netlify**: Drag & drop folder vào netlify.app/drop
- **Vercel**: `vercel deploy` từ folder chứa 7 files
- **GitHub Pages**: Push lên repo, bật Pages từ Settings
- **Cloudflare Pages**: Connect repo → auto deploy
- **Shared hosting**: Upload qua FTP/cPanel vào `public_html/`

### Option 2 — Web server tự cấu hình
```
Document root cần chứa:
├── index.html
├── 1pha.html
├── 3pha.html
├── engine.js
├── style.css
├── analytics.js
└── onboarding.js
```

Không yêu cầu PHP/Node/Python. Chỉ cần serve static files.

## Cấu hình Analytics (tuỳ chọn)

Mặc định analytics.js đã có placeholder. Để bật tracking, edit `analytics.js`:

```javascript
const GA4_ID = 'G-YOUR_ID_HERE';        // Google Analytics 4
const CLARITY_ID = 'YOUR_CLARITY_ID';   // Microsoft Clarity
```

Nếu không cấu hình, page vẫn chạy bình thường — chỉ không track user behavior.

## Tính năng đã được verify

✅ Trang load không lỗi JS (Chrome 80+, Safari 13.1+, Firefox 72+)
✅ Mobile responsive (iPhone SE 375×667 trở lên)
✅ Tính toán EVN biểu giá 6 bậc (Quyết định 1279/QĐ-BCT, hiệu lực 05/2025)
✅ Tính toán 3 pha TOU (thấp/bình thường/cao điểm)
✅ Logic ràng buộc DC ↔ AC ↔ ILR Last-Edited Wins
✅ Snap AC về biến tần chuẩn (1pha 22 mức, 3pha 34 mức)
✅ Pin BESS sync 2 chiều (Mục 5 ↔ Section 6A)
✅ Curtailment block (hiệu suất tận dụng năng lượng)
✅ Arbitrage TOU (3pha) — sạc đêm xả ngày
✅ Cashflow 30 năm
✅ NPV, IRR, Payback
✅ Reset toàn bộ + Reset per-field
✅ Xuất PDF báo cáo

## Performance

| Chỉ số | Giá trị |
|---|---|
| Tốc độ calculate() | 5-9ms |
| DOM nodes | ~2,100 |
| First Contentful Paint (đo trên hosting nhanh) | <500ms |
| Total Blocking Time | <50ms |

## Test coverage

Đã chạy **247 test cases trên JSDOM** (giả lập browser thật) qua 4 environments:
- 1pha Desktop, 1pha Mobile
- 3pha Desktop, 3pha Mobile

Kết quả: **247 PASS / 0 FAIL / 14 WARN** (warning chỉ là issue nhỏ về a11y label)

## Hỗ trợ trình duyệt

| Browser | Min version |
|---|---|
| Chrome | 80+ (2/2020) |
| Safari (iOS + macOS) | 13.1+ (3/2020) |
| Firefox | 72+ (1/2020) |
| Edge | 80+ (2/2020) |

Bao phủ **>97% users theo CanIUse 2026**.

## Cập nhật biểu giá

Khi EVN ra quyết định giá mới, edit `engine.js`:

```javascript
// Dòng ~288: Bậc giá điện sinh hoạt
const TIERS_SINHHOAT = [
  { max: 50, price: 1984 },     // Bậc 1
  { max: 100, price: 2050 },    // Bậc 2
  // ... cập nhật giá mới
];

// Dòng tương tự cho TIERS_KINHDOANH, TIERS_SANXUAT, TIME_OF_USE_3PHA
```

## License & Credits

Phát triển bởi Phat — solar PV consulting & teaching VN.
Sử dụng dữ liệu biểu giá từ Quyết định 1279/QĐ-BCT (Bộ Công Thương).
