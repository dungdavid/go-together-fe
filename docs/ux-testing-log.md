# Nhật ký test UX/UI — Nhật Ký Xê Dịch

Ghi lại quá trình test trực tiếp trên Chrome (qua Claude in Chrome) khi làm việc với Claude Code. Mỗi mục đều được tái hiện bằng tương tác thật (hover/click/gõ phím) trên dữ liệu thật của tài khoản `dinhdung`, không chỉ đọc code suông.

## Cách test

- Chạy `npm run dev -p 3001` (frontend) + backend NestJS trên cổng 3000.
- Dùng Chrome extension để điều khiển trình duyệt thật: click, hover, gõ phím, resize viewport (desktop 1440px & mobile 390px), đọc console log, đọc network request.
- Với các thay đổi dữ liệu thật (ví dụ test "Lưu chuyến đi"), luôn tạo entry có tên rõ ràng (`Test QA`, `Test dia diem`...) và **xoá lại qua API ngay sau khi xác nhận xong** để không làm bẩn dữ liệu thật.
- Sau mỗi lần sửa: chạy `npx tsc --noEmit` + `npx eslint <file>` trước, rồi mới verify bằng mắt trên trình duyệt.

## 1. Map tile (trang chủ)

| Hạng mục | Kết quả | Ghi chú |
|---|---|---|
| Chế độ "Dấu chân" | ✅ | Tô màu tỉnh theo góc nhìn hoạt động đúng sau khi thay bảng tra `placeProvince` (6 ID demo) bằng thuật toán point-in-polygon thật từ `lat/lng`. |
| Chế độ "So sánh" (chia đôi bản đồ) | ✅ | Divider kéo được; từng sửa 2 bug: (1) lớp overlay dùng `clip-path` trên pane Leaflet bị lệch vì pane đó to hơn viewport nhiều lần → chuyển sang tự vẽ SVG neo theo `latLngToContainerPoint`; (2) z-index 1000 đặt ngoài `MapContainer` khiến divider/nhãn đè lên cả popup đang mở → chuyển vào trong `MapContainer`, hạ z-index xuống 650 (giữa markerPane 600 và popupPane 700 của Leaflet). |
| Chế độ "Nhiệt độ" | ✅ | Tô đậm/nhạt theo tổng số ảnh + checklist + food item mỗi tỉnh; tooltip hiện đúng số liệu khi hover. |
| Tuyến hành trình (toggle) | ✅ | Nối các điểm theo `visitedAt` tăng dần bằng polyline nét đứt, hoạt động độc lập với cả 3 chế độ trên. |
| Ô tìm nhanh tỉnh thành | ✅ | Gõ có dấu/không dấu đều ra kết quả (chuẩn hoá qua `normalize("NFD")`); từng sửa 2 bug: (1) tỉnh có feature đảo xa trùng tên (Đà Nẵng, Khánh Hòa) khiến bay nhầm ra biển → đổi thuật toán chọn theo diện tích ring lớn nhất thay vì cả feature; (2) race condition giữa `setTimeout` đóng dropdown (từ lần tìm trước) và lần tìm mới → tìm 2 tỉnh liên tiếp bị mất kết quả → sửa bằng cách huỷ timer cũ ở mọi tương tác mới. |
| Popup hover marker | ✅ | Viết lại hoàn toàn: ảnh bìa (có fallback), chip góc nhìn đặc trưng theo icon (Mars/Venus/Heart, nền đặc màu thay vì tint mờ), ngày + tiến độ checklist, nút "Xem chi tiết" rút gọn căn phải thay vì full-width. Từng sửa 2 bug: (1) `mouseout` đóng popup ngay lập tức khiến không kịp bấm link bên trong → thêm độ trễ 250ms + huỷ khi hover vào chính popup; (2) key trùng React do GeoJSON có nhiều feature cùng tên (tỉnh tách đảo) → thêm index vào key. |

**Trạng thái:** đã test lại từ đầu (zoom ra tối đa, không zoom tay trước) cho cả 3 chế độ + tìm kiếm + popup ở lượt kiểm tra gần nhất — không còn lỗi console, không còn hiện tượng che khuất/mất tương tác.

## 2. Modal "Thêm chuyến đi"

### Bước 1 — Điểm đến
- Dời 2 caption ("Tên sẽ hiển thị...", "Dùng để xếp dòng thời gian...") xuống dưới input thay vì chen cạnh label 2 dòng.
- Bỏ "Chọn 1 góc nhìn" (thừa, 3 thẻ chọn đã tự giải thích).
- Thêm `active:scale` cho 3 thẻ "Ai đã đi?".
- Rút gọn nút "Tiếp tục sang Trải nghiệm/Kỷ niệm" → "Tiếp tục".
- **Còn thiếu (chưa làm, cần xác nhận riêng):** "Định vị toạ độ trên bản đồ" hiện chỉ là 2 ô số LAT/LNG trần trụi + hướng dẫn tự tìm trên Google Maps rồi copy-paste — rất khó dùng, nên thay bằng mini-map kéo-thả ghim ngay trong modal.

### Bước 2 — Trải nghiệm
- Ẩn thanh scrollbar ngang xấu ở dãy chip gợi ý (vẫn cuộn được, chỉ ẩn thanh cuộn mặc định của trình duyệt).
- Thêm hiệu ứng nhấn (`active:scale`, `transition`) cho: chip gợi ý, nút đổi loại trải nghiệm, nút xoá, nút "Thêm trải nghiệm".
- Checkbox "Đã làm/Chưa làm": thêm hiệu ứng scale khi tick, trước đây đổi màu tức thì không có animation.
- Đã test kỹ nghi vấn "giật cả modal khi tick checklist" — **không tái hiện được** khi test sạch trong cùng một phiên modal (nghi ngờ lần quan sát trước là do tự đổi kích thước cửa sổ Chrome giữa các lần test, không phải bug thật của app).

### Bước 3 — Kỷ niệm
- Rút gọn text hướng dẫn upload ảnh; **bỏ hẳn** câu "dán liên kết Google Photos/Imgur" vì tính năng này không hề được cài đặt trong code — text hứa một tính năng không tồn tại.
- Bỏ nhãn "Giọng văn tự do" (thừa) và dòng "Gợi ý: Cảm xúc, thời tiết..." — dòng này **trùng y hệt** placeholder của textarea ngay phía trên, chỉ giữ lại bộ đếm ký tự.

### An toàn khi lưu
- Thêm `disabled` cho toàn bộ cách đóng/điều hướng modal (nút X, backdrop, "Quay lại", "Hủy") trong lúc `createJourney.isPending` — chặn ngay trong hàm `close()` dùng chung.
- Đã test trực tiếp: bấm "Lưu chuyến đi" rồi bấm ngay "Quay lại" trong lúc đang hiện "Đang lưu..." — xác nhận không có tác dụng, modal vẫn ở bước 3 cho tới khi lưu xong.
- Tạo + xoá sạch 1 entry test ("Test QA") qua API sau khi xác nhận xong, không để lại dữ liệu rác.

### Phát hiện thêm (chưa sửa, cần quyết định)
- Nút "Lưu nháp" (cả desktop & mobile) hiện **không có `onClick`** — bấm vào không làm gì cả.

## 3. Mini-map chọn toạ độ + Lưu nháp (hoàn tất)

- **Mini-map** (`coordinate-picker-map.tsx`): thay 2 ô LAT/LNG thủ công bằng bản đồ Leaflet — click hoặc kéo ghim để đổi vị trí, nút "Về [tỉnh đã chọn]" bay tới bounds tỉnh. Phát hiện + sửa 1 bug thật: bấm nút recenter (nằm trong `MapContainer`) cũng vô tình kích hoạt listener click-đặt-ghim của Leaflet, vì Leaflet bind listener thẳng vào DOM nên chạy **trước** khi event tới được handler React (`stopPropagation` trong `onClick` không kịp) — sửa bằng cách kiểm tra `e.originalEvent.target.closest('[data-map-ui]')` ngay trong handler đặt ghim.
- **Lưu nháp** (`journey-draft.ts`): lưu nháp thật vào `localStorage` (trừ ảnh, vì `File` không serialize được), đóng modal; mở lại modal tự khôi phục kèm banner + nút "Bỏ nháp này"; lưu chuyến đi thành công thì tự xoá nháp cũ.
- Đã test đủ chu trình: chọn tỉnh xa → bấm recenter (toạ độ không đổi, đúng) → click thật trên map (toạ độ đổi đúng) → lưu nháp → đóng → mở lại (khôi phục đúng toàn bộ field + vị trí ghim) → bỏ nháp (reset sạch, `localStorage` rỗng). Không có lỗi console trong suốt quá trình.

## 4. Chuẩn hoá hiệu ứng hover/active toàn site (hoàn tất)

Rà hết các file còn lại chưa có hiệu ứng nhấn/hover: `badge.tsx` (`active:scale-95` khi render thành link/button), `place-card.tsx` (zoom ảnh khi hover + scale khi bấm cả card), `province-combobox.tsx` (scale cho nút trigger + từng item dropdown), `success-screen.tsx` (scale cho 2 nút CTA), `checklist.tsx` (checkbox phóng to khi tick, đồng bộ với checklist trong modal Thêm chuyến đi), `place-map.tsx` (scale cho link "Xem chi tiết" trong popup bản đồ), `app/profile/page.tsx` (hover nền đỏ nhạt + scale cho nút "Đăng xuất" — các dòng Thông báo/Tài khoản/Giới thiệu khác chưa có `onClick` thật nên không thêm hiệu ứng giả, tránh gây hiểu lầm là bấm được). `dialog.tsx` không cần sửa vì nút Close đã dùng component `Button` dùng chung, vốn đã có hiệu ứng.

Đã test trực tiếp trên Chrome: hover card ở `/places` (ảnh zoom đúng), tick/untick checklist ở trang chi tiết địa điểm (checkbox phóng to đúng khi done), mở popup marker ở `/map` và bấm "Xem chi tiết" (điều hướng đúng, không lỗi), hover nút "Đăng xuất" ở `/profile` (nền đỏ nhạt hiện rõ), chọn tỉnh trong combobox + chạy hết luồng tạo 1 chuyến đi test → Success Screen → bấm "Thêm chuyến khác" (modal reset đúng). Không có lỗi console trong suốt quá trình. Tạo + xoá sạch 1 entry test ("Test animation sweep") qua API sau khi xác nhận xong.

## 5. Việc còn tồn đọng

Không còn mục nào đang chờ xử lý từ các vòng test trước — cả map tile, modal "Thêm chuyến đi" (3 bước + mini-map + lưu nháp), và chuẩn hoá hiệu ứng hover/active toàn site đều đã hoàn tất và test trực tiếp trên Chrome.
