# Thiết Kế Cơ Sở Dữ Liệu — Bếp Tây Bắc (PostgreSQL)

Hệ thống sử dụng **PostgreSQL** kết hợp **Entity Framework Core (.NET 10)** với 4 bảng quan hệ chính nằm trong `backend/src/Shared/Entities/OrderEntities.cs` và `AppDbContext.cs`.

---

## 1. Sơ đồ quan hệ thực thể (ERD)

```mermaid
erDiagram
    customers ||--o{ orders : "dat"
    orders ||--|{ order_items : "gom"
    menu_items ||--o{ order_items : "thuoc"

    customers {
        int id PK
        varchar name
        varchar phone
    }

    menu_items {
        int id PK
        varchar name
        text description
        numeric price
        varchar category
        varchar image
        boolean is_popular
        varchar prep_time
    }

    orders {
        int id PK
        varchar order_code UK
        int customer_id FK
        numeric total_amount
        varchar status
        text note
        varchar dining_type
        varchar table_number
        varchar payment_method
        timestamptz created_at
        timestamptz updated_at
    }

    order_items {
        int id PK
        int order_id FK
        int menu_item_id FK
        int quantity
        numeric unit_price
    }

    app_settings {
        varchar key PK
        text value
        timestamptz updated_at
    }
```

---

## 2. Mô tả chi tiết các bảng

1. **`customers`**: Lưu thông tin khách hàng (`id`, `name`, `phone`), có index trên `phone`.
2. **`menu_items`**: Danh sách 16 món đặc sản Lai Châu / Tây Bắc được tự động seed qua `MenuSeeder.EnsureSeededAsync()`.
3. **`orders`**: Thông tin đơn đặt món (`order_code` duy nhất dạng `ORD-0001`, `customer_id` FK, `total_amount` do Backend tự tính từ DB, `status`, `note`, `dining_type`, `table_number`, `payment_method`, `created_at`, `updated_at`).
4. **`order_items`**: Chi tiết từng món trong đơn (`order_id` FK cascade, `menu_item_id` FK restrict, `quantity`, `unit_price` chốt tại thời điểm đặt).
5. **`app_settings`**: Lưu cấu hình tích hợp hệ thống (ví dụ `google_sheets_config` dạng JSON).
