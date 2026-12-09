# Kiến Trúc Hệ Thống Phân Tán — Bếp Tây Bắc (Đề Tài 04)

Tài liệu mô tả kiến trúc tổng thể, luồng xử lý bất đồng bộ qua RabbitMQ, kênh thông báo realtime và cơ chế chịu lỗi của hệ thống **Bếp Tây Bắc**.

---

## 1. Sơ Đồ Kiến Trúc Tổng Thể

```mermaid
flowchart LR
    Client["Trình duyệt Khách & Bếp (ReactJS + Vite)"]
    Nginx["Nginx Reverse Proxy (:3080)"]
    OrderApi["OrderApi (.NET 10 Minimal API)"]
    KitchenWorker["KitchenWorker (.NET 10 Worker)"]
    NotifService["NotificationService (.NET 10 WS / SignalR)"]
    Postgres[("PostgreSQL 16 (bep_tay_bac)")]
    RabbitMQ{{"RabbitMQ (orders.exchange)"}}
    GSheets["Google Sheets (Apps Script Webhook)"]

    Client -->|"HTTP / WebSocket"| Nginx
    Nginx -->|"/api/*"| OrderApi
    Nginx -->|"/ws/* & /hubs/*"| NotifService

    OrderApi <-->|"EF Core 10"| Postgres
    OrderApi -->|"Publish OrderCreated / OrderStatusChanged"| RabbitMQ
    OrderApi -.->|"Async Webhook (tùy chọn)"| GSheets

    RabbitMQ -->|"kitchen.orders.queue"| KitchenWorker
    KitchenWorker <-->|"EF Core 10"| Postgres
    KitchenWorker -->|"Publish OrderStatusChanged"| RabbitMQ
    KitchenWorker -.->|"Async Webhook (tùy chọn)"| GSheets

    RabbitMQ -->|"notification.order-status.queue"| NotifService
    NotifService -->|"Push Realtime JSON"| Client
```

---

## 2. Luồng Tuần Tự Đặt Món & Xử Lý Tại Bếp

```mermaid
sequenceDiagram
    actor Khach as Khách hàng
    participant UI as Frontend (React)
    participant API as OrderApi (.NET 10)
    participant DB as PostgreSQL
    participant MQ as RabbitMQ
    participant Worker as KitchenWorker
    participant Notif as NotificationService
    actor Bep as Màn hình Bếp

    Khach->>UI: Chọn món & bấm "Xác nhận đặt món"
    UI->>API: POST /orders
    API->>DB: Truy vấn giá món, tính total & lưu Order (Pending)
    API->>MQ: Publish OrderCreated (order.created)
    API-->>UI: 201 Created (ORD-0001)
    UI->>Notif: Mở WebSocket /ws/orders/ORD-0001

    MQ-->>Notif: Giao OrderCreated (notification.order-status.queue)
    Notif-->>Bep: Push OrderCreated qua /ws/kitchen

    MQ-->>Worker: Giao OrderCreated (kitchen.orders.queue, prefetch=1)
    Worker->>DB: Cập nhật trạng thái Preparing
    Worker->>MQ: Publish OrderStatusChanged (Preparing)
    MQ-->>Notif: Giao OrderStatusChanged
    Notif-->>UI: Push Preparing (cập nhật thanh tiến trình)
    Notif-->>Bep: Push Preparing (chuyển cột Đang chế biến)

    Note over Worker: Mô phỏng thời gian chế biến
    Worker->>DB: Reload kiểm tra chưa bị Hủy -> cập nhật Ready
    Worker->>MQ: Publish OrderStatusChanged (Ready)
    Worker->>MQ: BasicAck (sau khi lưu DB thành công)
    MQ-->>Notif: Giao OrderStatusChanged
    Notif-->>UI: Push Ready (Hoàn thành)
    Notif-->>Bep: Push Ready (chuyển cột Hoàn thành)
```

---

## 3. Vòng Đời Trạng Thái Đơn Hàng

```mermaid
stateDiagram-v2
    [*] --> Pending: Khách đặt đơn (POST /orders)
    Pending --> Preparing: Bếp nhận nấu / KitchenWorker xử lý
    Pending --> Cancelled: Bếp hủy đơn
    Preparing --> Ready: Bếp hoàn thành / KitchenWorker nấu xong
    Preparing --> Cancelled: Bếp hủy đơn
    Ready --> [*]
    Cancelled --> [*]
```

- Các chuyển đổi ngược hoặc sai luật (ví dụ `Ready → Pending`, `Cancelled → Preparing`) đều bị `OrderEndpoints` chặn và trả về **`409 Conflict`**.

---

## 4. Cơ Chế Chịu Lỗi & Đảm Bảo Độ Tin Cậy

1. **Bền vững thông điệp (Durability):**
   - Exchange `orders.exchange` (`topic`) và các queue `kitchen.orders.queue`, `notification.order-status.queue` đều khai báo `durable: true`.
   - Message gửi kèm `Persistent = true` để không mất đơn khi RabbitMQ khởi động lại.
2. **Manual ACK / NACK có kiểm soát:**
   - `KitchenWorker` cấu hình `prefetchCount: 1` (FIFO) và chỉ gọi `BasicAckAsync` **sau khi** cập nhật PostgreSQL thành công; nếu lỗi bất ngờ sẽ `BasicNackAsync(requeue: true)` và nghỉ 2 giây.
   - `NotificationRabbitWorker` chỉ ACK sau khi phát xong tới WebSocket/SignalR.
3. **Tự động kết nối lại (Auto-Reconnect):**
   - `OrderApi` retry kết nối & seed PostgreSQL tối đa 10 lần khi khởi động.
   - `KitchenWorker` và `NotificationService` có vòng lặp reconnect RabbitMQ mỗi 5 giây khi broker tạm ngưng.
   - Frontend [websocket.js](../frontend/src/services/websocket.js) tự động kết nối lại WebSocket sau 3 giây nếu mất kết nối.
4. **Không chặn luồng chính khi tích hợp ngoài:**
   - Đồng bộ Google Sheets (`GoogleSheetsSyncService`) chạy nền bất đồng bộ với timeout 12 giây; nếu mạng ngoài hoặc Google Apps Script lỗi, đơn hàng vẫn được lưu PostgreSQL và xử lý bình thường.
