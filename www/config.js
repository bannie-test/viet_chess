// Đi quân bằng giọng nói đang ẩn. Muốn bật lại: đổi thành true, đăng ký VoicePlugin trong MainActivity.java,
// thêm vào AndroidManifest.xml quyền RECORD_AUDIO cùng hai <queries> android.speech.RecognitionService và
// android.intent.action.TTS_SERVICE, rồi viết lại phần micrô trong hai trang chính sách quyền riêng tư.
// Tính năng này chỉ hiểu tiếng Việt.
export const VOICE = { enabled: false };

// Cấu hình quảng cáo. Mặc định là mã THỬ NGHIỆM của Google: hiện quảng cáo mẫu, không sinh tiền.
// Trước khi phát hành, thay ba mã dưới bằng mã đơn vị quảng cáo của bạn trên AdMob, và thay
// admob_app_id trong android/app/src/main/res/values/strings.xml.
export const ADS = {
  enabled: true,
  bannerId: 'ca-app-pub-3940256099942544/9214589741',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  // Quảng cáo toàn màn hình chỉ hiện giữa hai ván, sau ván đã chơi xong
  interstitialMinMinutes: 3,
  // Số câu đố mở sẵn. Các câu sau đó mở bằng quảng cáo có thưởng, mỗi quảng cáo mở puzzlesPerAd câu, và mở luôn
  freePuzzles: 9,
  puzzlesPerAd: 3,
};

// Máy chủ phòng chơi (Supabase). Khóa này là khóa công khai, được phép nằm trong ứng dụng;
// quyền truy cập do các hàm trong supabase/migrations quyết định. Không bao giờ đặt khóa bí mật ở đây.
export const ONLINE = {
  url: 'https://ugaayfmivphukflgbhfb.supabase.co',
  key: 'sb_publishable_g8n7-2DAHpHVlYMP-uKDow_NNWsyUa4',
};
