# Cờ vua 3d - trang phục dân gian (Cosplayed Chess)

Cờ vua 3D với bộ quân mặc trang phục dân gian Việt Nam, trên ba chất liệu: Đông Hồ, Gốm và Sơn mài.
Chơi với máy, hai người trên một máy, hoặc với bạn bè qua mã phòng. Có bài học, câu đố, xem lại ván và đi quân bằng giọng nói.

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
| `www/spoken.js` | Hiểu một nước đi được nói bằng tiếng Việt |
| `www/voice.js` | Micrô và phần hỏi đáp quanh một nước đi |
| `www/settings.js` | Các mục cài đặt |
| `www/rooms.js`, `supabase/` | Chơi qua mã phòng |
| `www/ads.js` | Quảng cáo AdMob |
| `android/` | Bản Android (Capacitor), có `VoicePlugin.java` để nghe và đọc tiếng Việt |
| `docs/` | Tài liệu thiết kế trò chơi |

Sau khi sửa hình trong `www/art/`, chạy lại:

```bash
npm run bake
```

Thư viện và phông chữ trong `www/vendor/` kèm giấy phép của chúng.
