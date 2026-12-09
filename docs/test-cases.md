# Kịch Bản Kiểm Thử Hệ Thống (Test Cases)

| Mã | Trường hợp kiểm thử | Đầu vào / Thao tác | Kết quả mong đợi |
|---|---|---|---|
| **TC01** | Truy cập thực đơn | `GET /menu` hoặc mở `/menu` | Trả về `200 OK` gồm đủ 16 đặc sản Lai Châu / Tây Bắc |
| **TC02** | Thêm món vào giỏ | Bấm "Chọn món", tăng/giảm số lượng | Tổng số lượng & tổng tiền tính chính xác, không âm, lưu `localStorage` |
| **TC03** | Tạo đơn hợp lệ | `POST /orders` đủ tên, SĐT 10 số, danh sách món | Trả về `201 Created`, Backend tự tính `total` từ DB, lưu PostgreSQL với `status = Pending` và phát `OrderCreated` lên RabbitMQ |
| **TC04** | Thiếu / sai thông tin đặt món | `POST /orders` thiếu tên, SĐT khác 10 số hoặc giỏ rỗng | Trả về `400 Bad Request` kèm thông báo lỗi tiếng Việt |
| **TC05** | Worker nhận đơn | `KitchenWorker` lắng nghe `kitchen.orders.queue` | Đọc đơn từ PostgreSQL, xử lý tuần tự FIFO, cập nhật `Preparing` $\to$ `Ready` và chỉ ACK sau khi lưu DB thành công |
| **TC06** | Chuyển trạng thái hợp lệ | `PATCH /orders/{id}/status` (`Pending → Preparing → Ready` hoặc `Cancelled`) | Cập nhật PostgreSQL, trả `200 OK`, phát sự kiện `OrderStatusChanged` lên RabbitMQ |
| **TC07** | Chuyển trạng thái sai luật | `PATCH /orders/{id}/status` từ `Ready` sang `Pending` | Trả về `409 Conflict`, dữ liệu DB giữ nguyên |
| **TC08** | RabbitMQ tạm dừng | Tắt container RabbitMQ rồi bật lại | `OrderApi` vẫn lưu đơn DB + ghi log cảnh báo; `KitchenWorker` tự kết nối lại sau 5 giây, message durable không bị mất |
| **TC09** | Worker tạm dừng | Tắt `KitchenWorker`, đặt đơn mới, sau đó bật lại | Message nằm bền vững trong `kitchen.orders.queue`, khi Worker bật lại tự động nhận và xử lý tiếp |
| **TC10** | Truy vấn đơn không tồn tại | `GET /orders/ORD-9999` | Trả về `404 Not Found` với JSON lỗi chuẩn |
