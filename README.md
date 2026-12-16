# Quét thẻ heo (pig_qr_scan)

App web cài lên màn hình chính (PWA): chạy trên **Android và iPhone**, không
qua CH Play / App Store, **dùng được khi không có Wi-Fi/4G**, có mạng lại thì
tự gửi dữ liệu.

## Chức năng
- Quét QR **liên tục** (không phải bấm cho từng lần). Mã dạng `"số tai","xxx",...`:
  chỉ lấy phần trước dấu phẩy đầu tiên.
- Mỗi lần quét gắn số tai với ô chuồng hiện tại rồi tự nhảy ô: ⬇ (A1→A2) hoặc
  ⬆ (A110→A109). Chọn Chuyền 2/3. Nhà mang thai P1/P2: dãy A–L, ô 1–110;
  nhà đẻ C1–C10: dãy A–D, ô 1–15 (theo file Excel kiểm kê). Nhà đẻ có bảng
  bấm số heo con cho nái vừa quét (không làm chậm việc quét).
- Thẻ vẫn còn trong khung hình sau khi quét: bỏ qua im lặng (không báo trùng).
- Số tai đã quét trước đó trong cùng đợt: **từ chối**, màn hình nháy đỏ, bíp 3 lần,
  rung, báo đã quét ở ô nào.
- Ô đã có con khác: vẫn ghi nhưng cảnh báo vàng (có thể vị trí đang bị lệch).
- ⏭ Ô trống: nhảy qua 1 ô. ↶ Hoàn tác: xoá lần quét/bỏ qua gần nhất, lùi ô.
- Hết dãy: chặn quét, gợi ý sang dãy kế (đi zíc-zắc: hết A ở ô cuối thì sang B đi ngược lại).
- Sửa vị trí bắt đầu: chạm vào ô vị trí → chọn nhà, dãy, gõ số ô, chiều quét.
- Nhập tay: đầu số tai (HWDP, HWPR, LXGP1, HWZD, HWQH, sửa được trong Cài đặt; hoặc tự gõ đầu số khác vào ô ✎) + bàn
  phím số to.
- Ghi chú nhanh cho con vừa quét (Rớt 1 bên tai, Rớt 2 bên tai, 2 bên tai khác
  nhau, … sửa được) + ghi chú tự do.
- Danh sách: lọc chuyền/nhà/dãy → hiện ngay số con của dãy (để so với heo
  thực tế), hoặc số con từng dãy của cả nhà; chạm để sửa/xoá.
- Đợt quét: chặn trùng theo từng đợt; đợt cũ vẫn được giữ.
- Xuất CSV (chia sẻ qua Zalo…), gửi dữ liệu lên một URL (Google Sheet qua
  `sync/apps_script.gs`). Gửi lại nhiều lần không bị nhân đôi (theo `id`).
- Google Sheet tự dựng các tab P1, P2, Nhà đẻ đúng thứ tự ô của file Excel
  kiểm kê + tab Tổng hợp (chọn chuyền, từ ngày) — không phải copy dán.

- Giao diện 2 ngôn ngữ (tiếng Việt / tiếng Trung), đổi bằng nút góc trên;
  tab ❓ Hướng dẫn. Dữ liệu gửi đi (ghi chú, tên chuyền) giữ nguyên tiếng Việt,
  chỉ phần hiển thị được dịch. Chữ nằm trong `i18n.js`.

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
