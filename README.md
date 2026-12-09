# 🏔️ Bếp Tây Bắc — Hệ Thống Đặt Món & Xử Lý Tại Bếp (Đề Tài 04)

Hệ thống đặt món và điều phối bếp theo kiến trúc **hướng sự kiện (Event-Driven / Distributed Architecture)** dành cho nhà hàng **Bếp Tây Bắc** (*Thu Lũm, Lai Châu, Việt Nam*).

Khách hàng đặt món từ trình duyệt sẽ được `OrderApi` lưu vào **PostgreSQL** và đẩy sự kiện qua **RabbitMQ** để `KitchenWorker` xử lý tuần tự (FIFO), đồng thời `NotificationService` đẩy cập nhật trạng thái **realtime** về màn hình theo dõi đơn hàng của khách và màn hình điều phối bếp qua **WebSocket / SignalR**.

---

## 1. Kiến Trúc & Công Nghệ Sử Dụng

| Thành phần | Công nghệ | Vai trò |
|---|---|---|
| **Frontend** | React 19, Vite 6, React Router 7, Lucide Icons | Giao diện Khách hàng (Thực đơn, Giỏ hàng, Thanh toán VietQR, Tra cứu) & Màn hình Bếp |
| **OrderApi** | C# / .NET 10 ASP.NET Core Minimal API, EF Core 10 | Cung cấp REST API (`/menu`, `/orders`, `/integrations/google-sheets`), tính tổng tiền từ DB & phát `OrderCreated` / `OrderStatusChanged` |
| **KitchenWorker** | .NET 10 `BackgroundService` | Lắng nghe `kitchen.orders.queue` từ RabbitMQ, xử lý tuần tự (`Pending → Preparing → Ready`), manual ACK/NACK |
| **NotificationService** | .NET 10 SignalR + Raw WebSocket | Lắng nghe `notification.order-status.queue`, phát realtime tới `/ws/orders/{id}`, `/ws/kitchen`, `/hubs/orders` |
| **Message Broker** | RabbitMQ 3 (Management Alpine) | Durable exchange `orders.exchange` (topic) & durable queues |
| **Database** | PostgreSQL 16 (Alpine) | Lưu `customers`, `menu_items` (16 đặc sản Lai Châu), `orders`, `order_items`, `app_settings` |
| **Reverse Proxy** | Nginx 1.27 (Alpine) | Phục vụ SPA Frontend, proxy `/api/` → `OrderApi` và `/ws/`, `/hubs/` → `NotificationService` |
| **Google Sheets Sync** | Google Apps Script (`Code.gs`) | Tự động đẩy đơn mới & cập nhật trạng thái đơn trực tiếp lên Google Sheets (`DonHang`, `DoanhThu`) |

---

## 2. Chạy Toàn Bộ Hệ Thống Bằng Docker (Khuyến Nghị)

Yêu cầu: **Docker Desktop** đang chạy.

```bash
docker compose up -d --build
```

Sau khi 6 container (`postgres`, `rabbitmq`, `order-api`, `kitchen-worker`, `notification-service`, `frontend`) khởi động thành công, truy cập tại:

| Dịch vụ | Địa chỉ truy cập | Ghi chú |
|---|---|---|
| **Website Bếp Tây Bắc** | `http://localhost:3080` | Bao gồm Khách hàng (`/menu`, `/cart`, `/checkout`, `/tracking`) & Bếp (`/kitchen`, `/kitchen/history`) |
| **OrderApi** | `http://localhost:5100` | Qua Nginx proxy: `http://localhost:3080/api/...` |
| **NotificationService** | `http://localhost:5101` | WebSocket qua Nginx: `ws://localhost:3080/ws/kitchen` |
| **KitchenWorker** | `http://localhost:5102/health` | Kiểm tra trạng thái worker |
| **RabbitMQ Management** | `http://localhost:15672` | Tài khoản mặc định: `guest` / `guest` |
| **PostgreSQL** | `localhost:5433` | DB: `bep_tay_bac`, User/Pass: `postgres` / `postgres` |

---

## 3. Chạy Phát Triển Cục Bộ (Local Dev)

Xem hướng dẫn chi tiết từng service tại [docs/backend-guide.md](docs/backend-guide.md):

1. **Frontend** (mặc định dùng Mock hoặc đặt `VITE_USE_MOCK=false` trong `frontend/.env`):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Mở `http://localhost:3000`.
2. **Backend (.NET 10 SDK)** — mở 3 terminal chạy lần lượt:
   ```bash
   dotnet run --project backend/src/OrderApi             # Port 5000
   dotnet run --project backend/src/KitchenWorker        # Port 5002
   dotnet run --project backend/src/NotificationService  # Port 5001
   ```

---

## 4. Tính Năng Nổi Bật

- **Khách hàng:**
  - Thực đơn **16 đặc sản Lai Châu / Tây Bắc** kèm bộ lọc danh mục, tìm kiếm tiếng Việt **không dấu**, sắp xếp giá/tên và thêm/giảm số lượng trực tiếp trên thẻ món.
  - Khung giờ phục vụ **`08:00 – 22:00`** với đồng hồ trực tiếp; tự động khóa đặt đơn mới khi ngoài giờ.
  - Thanh toán nhanh: chọn bàn 1 chạm (`Bàn 01`–`Bàn 08`, bắt buộc nhập số bàn khi *Ăn tại quán*), chip ghi chú nhanh, lưu thông tin khách đã đặt trong **3 tiếng**, kiểm tra SĐT đúng **10 chữ số**, tạo mã **VietQR MB Bank** tự động kèm nút sao chép STK.
  - Tra cứu tiến trình chế biến **realtime** qua WebSocket và nút **Đặt lại đơn này** 1 chạm.
- **Màn hình Bếp (`/kitchen`) & Lịch sử (`/kitchen/history`):**
  - Bảng 4 cột (`Đơn mới`, `Đang chế biến`, `Hoàn thành`, `Đã hủy`) kèm nút thao tác **1 chạm** (`Nhận` / `Xong`) ngay trên thẻ thu gọn.
  - Tự động tách & lưu đơn ngày cũ sang **Lịch sử** khi qua ngày mới hoặc tự chốt ngày sau `22:00` khi đã xử lý hết đơn.
  - Tích hợp **đồng bộ tự động lên Google Sheets** ngay khi bấm thanh toán (gộp dọc thông tin chung cho đơn nhiều món, cập nhật trạng thái & tính doanh thu tự động qua [Code.gs](docs/google-apps-script/Code.gs)).

---

## 5. Tài Liệu & Kịch Bản Kiểm Thử

- [docs/architecture.md](docs/architecture.md) — Sơ đồ kiến trúc, luồng sự kiện RabbitMQ & cơ chế chịu lỗi
- [docs/api-contract.md](docs/api-contract.md) — Hợp đồng REST API, RabbitMQ & WebSocket/SignalR
- [docs/database.md](docs/database.md) — Thiết kế CSDL PostgreSQL & sơ đồ ERD
- [docs/backend-guide.md](docs/backend-guide.md) — Hướng dẫn chạy & kiểm thử Backend `.NET 10`
- [docs/test-cases.md](docs/test-cases.md) — Bộ 10 kịch bản kiểm thử hệ thống (`TC01–TC10`)

---

## 6. Kịch Bản Demo Nhanh (Khi Bảo Vệ Đồ Án)

1. Mở 2 cửa sổ trình duyệt cạnh nhau:
   - Cửa sổ 1: `http://localhost:3080/menu` (Khách hàng)
   - Cửa sổ 2: `http://localhost:3080/kitchen` (Màn hình Bếp)
2. Ở cửa sổ Khách hàng: chọn 2 món → bấm **Đặt ngay** → chọn bàn, nhập SĐT 10 số → bấm **Xác nhận đặt món**.
3. Quan sát **cả 2 màn hình tự cập nhật realtime** (không cần `F5`): Khách chuyển sang trang theo dõi (`Pending → Preparing → Ready`), Bếp nhận đơn mới ngay lập tức (và Google Sheets tự ghi dòng đơn nếu đã bật webhook).
4. Demo chịu lỗi (`TC08` / `TC09`):
   - Tắt `kitchen-worker` (`docker compose stop kitchen-worker`) → đặt đơn mới → thấy message nằm an toàn trong `kitchen.orders.queue` trên RabbitMQ UI (`http://localhost:15672`) → bật lại `kitchen-worker` → đơn tự động được xử lý tiếp không mất dữ liệu.
