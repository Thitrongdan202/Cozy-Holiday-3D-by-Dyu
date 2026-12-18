<p align="center">
  <img src="assets/banner.svg" width="100%" alt="Holiday Glow 3D — Bốn khung cảnh tương tác cho Giáng Sinh và Năm Mới">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Th%E1%BA%BB-4-F2CCD8?style=flat-square&amp;labelColor=625D70" alt="4 thẻ">
  <img src="https://img.shields.io/badge/M%E1%BB%9F-offline-C5DFD6?style=flat-square&amp;labelColor=625D70" alt="Mở offline">
  <img src="https://img.shields.io/badge/Giao%20di%E1%BB%87n-s%C3%A1ng%20%C2%B7%20t%E1%BB%91i-DED7F6?style=flat-square&amp;labelColor=625D70" alt="Giao diện sáng và tối">
</p>

<p align="center">
  Chọn một thẻ, bật nhạc rồi xoay cây thông để tìm chú mèo giữa những hộp quà.<br>
  Đến đêm giao thừa, chạm lên bầu trời để cùng mèo ngắm pháo hoa bên hồ.
</p>

## Xem trước

![Bốn thẻ Cây thông Noel, Người tuyết, Pháo hoa và Cây mai Tết](assets/preview-main.png)

<p align="center"><sub>Chọn Giáng Sinh hoặc Năm Mới để xem riêng hai thẻ cùng mùa.</sub></p>

<p align="center">
  <img src="assets/preview-detail.png" width="680" alt="Hai chùm pháo hoa hình trái tim phản chiếu trên mặt hồ trong chế độ tối"><br>
  <sub>Thẻ Pháo hoa khi phóng to · Kiểu Trái tim · Happy New Year của ABBA</sub>
</p>

## Có gì trong mỗi thẻ?

- **Cây thông Noel** · Kéo để xoay cả cây và những hộp quà. Chạm lên trời để bật hoặc tắt tuyết.
- **Người tuyết** · Xoay chú mèo tuyết cùng đèn lồng để nhìn chiếc đuôi cong phía sau.
- **Pháo hoa** · Chạm để chọn điểm nổ hoặc bật **Tự bắn**. Có bốn kiểu Đa sắc, Trái tim, Mưa vàng và Hoa hồng.
- **Cây mai Tết** · Bật **Tự xoay** để ngắm hoa mai và những phong bao lì xì từ mọi phía.
- **Màu lông mèo** · Chọn riêng Cam sữa, Xám khói, Trà sữa hoặc Bò sữa cho thẻ cây thông, pháo hoa và cây mai.
- **Nhạc theo mùa** · Nhấn ▶ để nghe nhạc có sẵn hoặc chọn **Gắn MP3 gốc** để dùng bài hát trên máy.

## Mở và dùng ngay

Chỉ cần kết nối mạng khi tải về. Sau khi giải nén, giữ các thư mục cạnh `index.html` để mở lại cả khi ngoại tuyến.

### Cách 1 · Một dòng PowerShell trên Windows

Mở **PowerShell**, dán dòng dưới đây rồi nhấn **Enter**. Lệnh sẽ tải bộ thẻ về thư mục **Flash-Card** trên Desktop, giải nén, xóa tệp ZIP tạm và mở trình duyệt.

```powershell
$d=Join-Path ([Environment]::GetFolderPath('Desktop')) 'Flash-Card'; $z=Join-Path $env:TEMP ("fc-"+[guid]::NewGuid()+".zip"); try { Invoke-WebRequest "https://github.com/Thitrongdan202/flash-card/archive/refs/heads/main.zip" -OutFile $z -UseBasicParsing -ErrorAction Stop; Expand-Archive -LiteralPath $z -DestinationPath $d -Force -ErrorAction Stop; Start-Process (Join-Path $d 'flash-card-main\index.html') } finally { Remove-Item -LiteralPath $z -Force -ErrorAction SilentlyContinue }
```

### Cách 2 · Tải ZIP thủ công

1. Chọn **Code → Download ZIP** hoặc [tải trực tiếp bộ thẻ](https://github.com/Thitrongdan202/flash-card/archive/refs/heads/main.zip).
2. Giải nén và mở thư mục `flash-card-main`.
3. Nhấp đúp vào **index.html**.

**Thử ngay** · Bấm ↗ cạnh tên thẻ **Pháo hoa**. Bấm **Đa sắc** một lần để chuyển sang **Trái tim**, rồi chạm lên bầu trời đêm.

<details>
<summary>Phím tắt và thao tác</summary>

- Nhấn <kbd>Esc</kbd> hoặc bấm vào nền mờ để thu nhỏ thẻ.
- Kéo trực tiếp trên cảnh 3D hoặc dùng thanh trượt để đổi góc nhìn.
- Bấm biểu tượng mặt trăng trên đầu trang để chuyển sang chế độ tối.

</details>

<details>
<summary>Đổi màu mèo và thay nhạc</summary>

Bấm một chấm màu ở góc trên bên phải của thẻ. Màu đã chọn được giữ khi phóng to và trở về **Cam sữa** khi tải lại trang.

Chọn **Gắn MP3 gốc → Chọn MP3 → Xong**. Hai thẻ cùng mùa dùng chung tệp trong lần mở trang đó. Để dùng bài hát cho những lần sau, xem [hướng dẫn trong thư mục nhạc](music/HUONG-DAN-NHAC.txt).

</details>

<details>
<summary>Cấu trúc thư mục</summary>

- [index.html](index.html) — Trang mở bộ thẻ.
- [css/](css/) — Bố cục, màu sắc và giao diện sáng tối.
- [js/](js/) — Điều khiển, âm thanh, các cảnh lễ hội và thư viện Three.js đi kèm.
- [music/](music/) — Ba bài hát và hướng dẫn thay nhạc.
- [assets/](assets/) — Banner và ảnh chụp giao diện cho README.

</details>

---

<p align="center"><sub>Made by Dyu</sub></p>
