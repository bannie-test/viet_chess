// Cấu hình quảng cáo. Mặc định là mã THỬ NGHIỆM của Google: hiện quảng cáo mẫu, không sinh tiền.
// Trước khi phát hành, thay hai mã dưới bằng mã đơn vị quảng cáo của bạn trên AdMob, và thay
// admob_app_id trong android/app/src/main/res/values/strings.xml.
export const ADS = {
  enabled: true,
  bannerId: 'ca-app-pub-3940256099942544/9214589741',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  // Quảng cáo toàn màn hình chỉ hiện giữa hai ván, sau ván đã chơi xong
  interstitialMinMinutes: 3,
};

// Máy chủ phòng chơi (Supabase). Khóa này là khóa công khai, được phép nằm trong ứng dụng;
// quyền truy cập do các hàm trong supabase/migrations quyết định. Không bao giờ đặt khóa bí mật ở đây.
export const ONLINE = {
  url: 'https://ugaayfmivphukflgbhfb.supabase.co',
  key: 'sb_publishable_g8n7-2DAHpHVlYMP-uKDow_NNWsyUa4',
};
