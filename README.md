# Quét thẻ heo (pig_qr_scan)

App web cài lên màn hình chính (PWA): chạy trên **Android và iPhone**, không
qua CH Play / App Store, **dùng được khi không có Wi-Fi/4G**, có mạng lại thì
tự gửi dữ liệu.

## Chức năng
- Quét QR **liên tục** (không phải bấm cho từng lần). Mã dạng `"số tai","xxx",...`:
  chỉ lấy phần trước dấu phẩy đầu tiên.
- Mỗi lần quét gắn số tai với ô chuồng hiện tại rồi tự nhảy ô: ⬇ (A1→A2) hoặc
  ⬆ (A108→A107). Nhà P1/P2, dãy A–L, ô 1–108.
- Thẻ vẫn còn trong khung hình sau khi quét: bỏ qua im lặng (không báo trùng).
- Số tai đã quét trước đó trong cùng đợt: **từ chối**, màn hình nháy đỏ, bíp 3 lần,
  rung, báo đã quét ở ô nào.
- Ô đã có con khác: vẫn ghi nhưng cảnh báo vàng (có thể vị trí đang bị lệch).
- ⏭ Ô trống: nhảy qua 1 ô. ↶ Hoàn tác: xoá lần quét/bỏ qua gần nhất, lùi ô.
- Hết dãy: chặn quét, gợi ý sang dãy kế (từ ô 1 ⬇ hoặc từ ô 108 ⬆).
- Sửa vị trí bắt đầu: chạm vào ô vị trí → chọn nhà, dãy, gõ số ô, chiều quét.
- Nhập tay: đầu số tai (HWDP, HWPR, LXGP1, sửa được trong Cài đặt) + bàn
  phím số to.
- Ghi chú nhanh cho con vừa quét (Rớt 1 bên tai, Rớt 2 bên tai, 2 bên tai khác
  nhau, … sửa được) + ghi chú tự do.
- Danh sách: tìm số tai/ô, lọc theo dãy, chạm để sửa/xoá, đánh dấu ô bị trùng.
- Đợt quét: chặn trùng theo từng đợt; đợt cũ vẫn được giữ.
- Xuất CSV (chia sẻ qua Zalo…), gửi dữ liệu lên một URL (Google Sheet qua
  `sync/apps_script.gs`). Gửi lại nhiều lần không bị nhân đôi (theo `id`).

## Đọc mã
- Android Chrome: dùng `BarcodeDetector` có sẵn của máy (rất nhanh).
- iPhone Safari: `jsQR` chạy trong Web Worker, chỉ giải mã ô vuông giữa
  khung ngắm (đo được ~0.1–0.16 s/khung trên chiếc điện thoại này).

## Chạy thử
```
npm test                       # logic lõi
python3 -m http.server 8765    # mở http://localhost:8765 trên chính máy này
```
Trình duyệt chỉ cho mở camera trên `https://` hoặc `localhost`, nên muốn dùng
trên điện thoại khác thì phải đưa app lên một địa chỉ có HTTPS.

## Cài lên điện thoại
- Android (Chrome): mở link → menu ⋮ → *Thêm vào màn hình chính*.
- iPhone (Safari): mở link → nút Chia sẻ → *Thêm vào MH chính*.
Mở 1 lần khi có mạng; sau đó dùng offline được.

Khi sửa code: tăng `CACHE` trong `sw.js` và `VERSION` trong `app.js`.
