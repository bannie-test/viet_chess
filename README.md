# Cờ vua 3d - trang phục dân gian (Cosplayed Chess)

Cờ vua 3D với bộ quân mặc trang phục dân gian Việt Nam, trên ba chất liệu: Đông Hồ, Gốm và Sơn mài.
Chơi với máy, hai người trên một máy, hoặc với bạn bè qua mã phòng. Có bài học, câu đố và xem lại ván. Chữ trong game có tiếng Việt và tiếng Anh, mặc định theo ngôn ngữ của máy.

Người làm: **Bannie** (solo dev).

## Chạy và kiểm tra

Cần Node.js 24 trở lên.

```bash
npm install
```

```bash
npm start
```

Mở <http://localhost:8080>. Chạy toàn bộ kiểm tra:

```bash
npm test
```

Đưa trang vào bản Android rồi mở Android Studio:

```bash
npm run android
```

## Các tệp

| Nơi | Nội dung |
|---|---|
| `www/index.html`, `style.css`, `main.js` | Trang, giao diện và các màn hình |
| `www/game.js` | Bàn cờ: cảnh 3D, thao tác, chuyển động, luật và trạng thái ván |
| `www/engine.js` | Máy chơi cờ |
| `www/attack.js`, `www/art/` | Hình quân cờ và đòn đánh |
| `www/models/` | Bản nhẹ của quân cờ dùng trên bàn, tạo từ `www/art/` bằng `npm run bake` |
| `www/i18n.js`, `www/english.js` | Ngôn ngữ của game và bản dịch tiếng Anh |
| `www/spoken.js`, `www/voice.js` | Đi quân bằng giọng nói, đang ẩn (`VOICE` trong `www/config.js`) |
| `www/settings.js` | Các mục cài đặt |
| `www/online.js`, `supabase/` | Chơi qua mã phòng |
| `www/ads.js` | Quảng cáo AdMob |
| `android/` | Bản Android (Capacitor) |
| `docs/` | Tài liệu thiết kế trò chơi |

Thêm hay sửa chữ trong game: viết tiếng Việt ngay chỗ dùng trong `t('…')`, rồi thêm bản tiếng Anh vào `www/english.js`. `npm test` báo chữ nào còn thiếu bản dịch.

Sau khi sửa hình trong `www/art/`, chạy lại:

```bash
npm run bake
```

Thư viện và phông chữ trong `www/vendor/` kèm giấy phép của chúng.
