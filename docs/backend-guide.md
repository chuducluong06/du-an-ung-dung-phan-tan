# Hướng Dẫn Chạy & Kiểm Thử Backend (.NET 10)

Hệ thống Backend của **Bếp Tây Bắc** gồm 4 project trong `backend/OrderProcessingSystem.sln`:
- **`Shared`**: Entity PostgreSQL, `AppDbContext`, `MenuSeeder` (16 món Lai Châu / Tây Bắc), `OrderStatuses`, `EventContracts`, `RabbitMqPublisher`, `GoogleSheetsSyncService`.
- **`OrderApi`** (Dev: `5000` / Docker: `5100`): ASP.NET Core Minimal API cung cấp REST API và phát sự kiện RabbitMQ.
- **`KitchenWorker`** (Dev: `5002` / Docker: `5102`): BackgroundService tiêu thụ `kitchen.orders.queue`, xử lý tuần tự (FIFO), cập nhật PostgreSQL và phát `OrderStatusChanged`.
- **`NotificationService`** (Dev: `5001` / Docker: `5101`): SignalR / WebSocket service nhận `OrderCreated` & `OrderStatusChanged` từ RabbitMQ và đẩy thông báo realtime về Client.

---

## 1. Yêu cầu hạ tầng cục bộ

- **.NET 10 SDK** (`dotnet --version` $\ge$ `10.0`)
- **PostgreSQL 16+** chạy tại `localhost:5432` (database `bep_tay_bac`, user `postgres`, password `postgres` — hoặc cấu hình trong `appsettings.json` / biến môi trường).
- **RabbitMQ 3/4 Management** chạy tại `localhost:5672` (Management UI: `http://localhost:15672`, tài khoản mặc định `guest` / `guest`).

*(Với Docker, toàn bộ PostgreSQL, RabbitMQ, 3 service .NET và Frontend Nginx được khởi chạy tự động bằng 1 lệnh `docker compose up -d --build`.)*

---

## 2. Khởi chạy từng Service

Mở 3 cửa sổ terminal riêng biệt tại thư mục gốc dự án:

**Terminal 1 — OrderApi (Port 5000):**
```bash
dotnet run --project backend/src/OrderApi
```
Khi khởi động, `OrderApi` tự động tạo 5 bảng (`customers`, `menu_items`, `orders`, `order_items`, `app_settings`) và seed đủ 16 món đặc sản Lai Châu / Tây Bắc.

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

# 2. Lấy thực đơn 16 món Lai Châu / Tây Bắc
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
