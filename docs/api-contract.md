# API Contract — Hệ Thống Đặt Món & Xử Lý Tại Bếp (Bếp Tây Bắc)

Tài liệu này thống nhất giao tiếp giữa **Frontend (ReactJS + Vite)** và **Backend (C# / .NET 10 ASP.NET Core Minimal API + PostgreSQL + RabbitMQ + SignalR/WebSocket)** theo Đề tài 04.

---

## 1. Thông tin chung

| Thành phần | Địa chỉ cục bộ (Dev) | Địa chỉ Docker (Host) | Địa chỉ Docker Network |
|---|---|---|---|
| Frontend Web | `http://localhost:3000` | `http://localhost:3080` | `http://frontend:80` |
| Order API (.NET 10 Minimal API) | `http://localhost:5000` | `http://localhost:5100` (hoặc `/api`) | `http://order-api:8080` |
| Notification Service (SignalR / WS) | `http://localhost:5001` | `http://localhost:5101` (hoặc `/ws`) | `http://notification-service:8080` |
| Kitchen Worker (.NET 10) | `http://localhost:5002` | `http://localhost:5102` | `http://kitchen-worker:8080` |
| RabbitMQ Management | `http://localhost:15672` | `http://localhost:15672` | `amqp://rabbitmq:5672` |
| PostgreSQL | `localhost:5432` | `localhost:5433` | `postgres:5432` |

- **Content-Type:** `application/json; charset=utf-8`
- **Tiền tệ:** VNĐ (số nguyên / `decimal`, Backend luôn tự tính `total` từ giá món trong Database).
- **Thời gian:** Chuẩn ISO-8601 UTC / `+07:00` (VD: `2026-11-30T09:30:00+07:00`).

---

## 2. Trạng thái đơn hàng & Quy tắc chuyển đổi

| Trạng thái (`status`) | Hiển thị tiếng Việt | Ý nghĩa |
|---|---|---|
| `Pending` | Chờ xử lý | Đơn mới tạo, đang chờ bếp tiếp nhận |
| `Preparing` | Đang chế biến | Đầu bếp đã nhận và đang nấu |
| `Ready` | Đã hoàn thành | Món đã xong, sẵn sàng phục vụ |
| `Cancelled` | Đã hủy | Đơn bị hủy bỏ |

**Luồng chuyển trạng thái hợp lệ:**
- `Pending` → `Preparing` | `Cancelled`
- `Preparing` → `Ready` | `Cancelled`
- `Ready` / `Cancelled`: Trạng thái cuối (không cho chuyển tiếp; trả về HTTP `409 Conflict` nếu vi phạm).

---

## 3. REST API Endpoints (Order API)

### 3.1. Lấy danh sách thực đơn
- **Endpoint:** `GET /menu`
- **Response `200 OK`:**
```json
[
  {
    "id": 1,
    "name": "Thịt Trâu Gác Bếp Lai Châu",
    "description": "Đặc sản trứ danh vùng cao Lai Châu (200g): thịt bắp trâu bản tẩm mắc khén, hạt dổi, ớt rừng hun khói củi nhãn chấm chẩm chéo.",
    "price": 185000,
    "category": "Món Nướng & Gác Bếp",
    "image": "/images/trau-gac-bep.jpg",
    "isPopular": true,
    "prepTime": "10-12 phút"
  }
]
```

### 3.2. Tạo đơn đặt món mới
- **Endpoint:** `POST /orders`
- **Request Body:**
```json
{
  "customer": {
    "name": "Nguyễn Văn An",
    "phone": "0901234567"
  },
  "items": [
    { "menu_item_id": 1, "quantity": 1 },
    { "menu_item_id": 5, "quantity": 2 }
  ],
  "note": "Ít cay, thêm chẩm chéo",
  "diningType": "dine_in",
  "tableNumber": "Bàn 05",
  "paymentMethod": "qr"
}
```
- **Lưu ý nghiệp vụ:**
  - Validate `customer.name` (không rỗng, tối thiểu 2 ký tự), `customer.phone` (đúng 10 chữ số `0xxxxxxxxx` hoặc `+84xxxxxxxxx`), `items` (không rỗng, `quantity >= 1`).
  - Backend truy vấn giá món từ bảng `menu_items`, tự tính `total`, lưu vào PostgreSQL với `status = "Pending"`, sau đó publish sự kiện `OrderCreated` lên RabbitMQ.
- **Response `201 Created`:**
```json
{
  "id": "ORD-0001",
  "customer": {
    "name": "Nguyễn Văn An",
    "phone": "0901234567"
  },
  "items": [
    {
      "menu_item_id": 1,
      "id": 1,
      "name": "Thịt Trâu Gác Bếp Lai Châu",
      "price": 185000,
      "quantity": 1,
      "category": "Món Nướng & Gác Bếp",
      "image": "/images/trau-gac-bep.jpg"
    }
  ],
  "total": 185000,
  "note": "Ít cay, thêm chẩm chéo",
  "diningType": "dine_in",
  "tableNumber": "Bàn 05",
  "paymentMethod": "qr",
  "status": "Pending",
  "createdAt": "2026-12-04T09:00:00Z",
  "updatedAt": "2026-12-04T09:00:00Z"
}
```
- **Lỗi:** `400 Bad Request` nếu thiếu thông tin hoặc `menu_item_id` không tồn tại.

### 3.3. Lấy danh sách đơn hàng
- **Endpoint:** `GET /orders`
- **Query tùy chọn:** `?status=Pending`
- **Response `200 OK`:** Mảng các đối tượng Order sắp xếp mới nhất trước.

### 3.4. Tra cứu chi tiết 1 đơn hàng
- **Endpoint:** `GET /orders/{id}`
- **Response `200 OK`:** Đối tượng Order chi tiết.
- **Lỗi:** `404 Not Found` nếu mã đơn không tồn tại.

### 3.5. Cập nhật trạng thái đơn hàng (Bếp)
- **Endpoint:** `PATCH /orders/{id}/status`
- **Request Body:**
```json
{
  "status": "Preparing"
}
```
- **Hành vi:** Kiểm tra chuyển trạng thái hợp lệ, cập nhật PostgreSQL và phát sự kiện `OrderStatusChanged` lên RabbitMQ.
- **Response `200 OK`:** Đối tượng Order sau khi cập nhật.
- **Lỗi:** `404 Not Found` (không thấy đơn), `409 Conflict` (chuyển trạng thái không hợp lệ).

### 3.6. Kiểm tra sức khỏe dịch vụ (Health Check)
- **Endpoint:** `GET /health`
- **Response `200 OK`:** `{ "status": "Healthy", "service": "OrderApi" }`

### 3.7. Tích hợp đồng bộ Google Sheets
- `GET /integrations/google-sheets` — Lấy cấu hình webhook hiện tại.
- `PUT /integrations/google-sheets` — Lưu & bật/tắt tự động đồng bộ (`{ enabled, webhookUrl, syncOnCreate, syncOnStatusChange }`).
- `POST /integrations/google-sheets/test` — Kiểm tra kết nối tới Google Apps Script Web App URL.
- `POST /integrations/google-sheets/sync` — Đẩy đồng bộ hàng loạt đơn hàng từ PostgreSQL sang Google Sheets.

---

## 4. Hợp đồng Sự kiện RabbitMQ (Event Contracts)

### 4.1. Sự kiện `OrderCreated`
- **Exchange:** `orders.exchange` (topic, durable)
- **Routing Key:** `order.created`
- **Queue:** `kitchen.orders.queue` (durable)
```json
{
  "event": "OrderCreated",
  "order_id": "ORD-0001",
  "created_at": "2026-11-30T09:00:00Z"
}
```

### 4.2. Sự kiện `OrderStatusChanged`
- **Exchange:** `orders.exchange` (topic, durable)
- **Routing Key:** `order.status.changed`
- **Queue:** `notification.order-status.queue` (durable)
```json
{
  "event": "OrderStatusChanged",
  "order_id": "ORD-0001",
  "status": "Preparing",
  "occurred_at": "2026-11-30T09:05:00Z"
}
```

---

## 5. Kênh Realtime (Notification Service)

- **WebSocket khách hàng:** `/ws/orders/{orderId}` (nhận `OrderStatusChanged` cho riêng đơn đang theo dõi)
- **WebSocket màn hình Bếp:** `/ws/kitchen` (nhận cả `OrderCreated` và `OrderStatusChanged`)
- **SignalR Hub:** `/hubs/orders` (`JoinOrderGroup`, `LeaveOrderGroup`, `JoinKitchenGroup`)
- **Payload gửi về Frontend (`TrackingPage` & `KitchenDashboard`):**
```json
{
  "event": "OrderStatusChanged",
  "order_id": "ORD-0001",
  "status": "Preparing",
  "occurred_at": "2026-11-30T09:05:00Z"
}
```

---

## 6. Định dạng lỗi chuẩn

```json
{
  "message": "Không tìm thấy đơn hàng ORD-9999.",
  "status": 404
}
```
