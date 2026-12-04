# Hướng Dẫn Chạy & Kiểm Thử Backend (.NET 10)

Hệ thống Backend của **Bếp Tây Bắc** gồm 4 project trong `backend/OrderProcessingSystem.sln`:
- **`Shared`**: Entity PostgreSQL, `AppDbContext`, `MenuSeeder` (12 món Tây Bắc), `OrderStatuses`, `EventContracts`, `RabbitMqPublisher`.
- **`OrderApi`** (Port `5000`): ASP.NET Core Minimal API cung cấp REST API và phát sự kiện RabbitMQ.
- **`KitchenWorker`** (Port `5002`): BackgroundService tiêu thụ `kitchen.orders.queue`, xử lý tuần tự (FIFO), cập nhật PostgreSQL và phát `OrderStatusChanged`.
- **`NotificationService`** (Port `5001`): SignalR / WebSocket service nhận `OrderStatusChanged` và đẩy thông báo realtime về Client (hoàn thiện chi tiết ở Tuần 4).

---

## 1. Yêu cầu hạ tầng cục bộ

- **.NET 10 SDK** (`dotnet --version` $\ge$ `10.0`)
- **PostgreSQL 16+** chạy tại `localhost:5432` (database `bep_tay_bac`, user `postgres`, password `postgres` — hoặc cấu hình trong `appsettings.json` / biến môi trường).
- **RabbitMQ 3/4 Management** chạy tại `localhost:5672` (Management UI: `http://localhost:15672`, tài khoản mặc định `guest` / `guest`).

*(Sang Ngày 27, toàn bộ PostgreSQL, RabbitMQ và 4 service sẽ được khởi chạy tự động bằng 1 lệnh `docker compose up --build`.)*

---

## 2. Khởi chạy từng Service

Mở 3 cửa sổ terminal riêng biệt tại thư mục gốc dự án:

**Terminal 1 — OrderApi (Port 5000):**
```bash
dotnet run --project backend/src/OrderApi
```
Khi khởi động, `OrderApi` tự động tạo 4 bảng (`customers`, `menu_items`, `orders`, `order_items`) và seed đủ 12 món đặc sản Tây Bắc.

**Terminal 2 — KitchenWorker (Port 5002):**
```bash
dotnet run --project backend/src/KitchenWorker
```
`KitchenWorker` tự động kết nối RabbitMQ, lắng nghe `kitchen.orders.queue` và tự thử kết nối lại mỗi 5 giây nếu RabbitMQ chưa sẵn sàng.

**Terminal 3 — NotificationService (Port 5001):**
```bash
dotnet run --project backend/src/NotificationService
```

---

## 3. Kiểm thử nhanh bằng `backend/requests.http` hoặc PowerShell

```powershell
# 1. Kiểm tra Health Check
Invoke-RestMethod http://localhost:5000/health

# 2. Lấy thực đơn 12 món Tây Bắc
Invoke-RestMethod http://localhost:5000/menu

# 3. Tạo đơn mới (OrderApi lưu PostgreSQL & phát OrderCreated lên RabbitMQ)
$body = @{
  customer = @{ name = "Nguyễn Văn An"; phone = "0901234567" }
  items = @(
    @{ menu_item_id = 1; quantity = 1 },
    @{ menu_item_id = 5; quantity = 2 }
  )
  note = "Ít cay"
} | ConvertTo-Json -Depth 4

Invoke-RestMethod -Method Post -Uri http://localhost:5000/orders -ContentType "application/json" -Body $body
```
