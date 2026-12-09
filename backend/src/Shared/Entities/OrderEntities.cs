using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Shared.Entities;

[Table("customers")]
public class Customer
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [MaxLength(150)]
    [Column("name")]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    [Column("phone")]
    public string Phone { get; set; } = string.Empty;

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}

[Table("menu_items")]
public class MenuItem
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    [Column("name")]
    public string Name { get; set; } = string.Empty;

    [Column("description")]
    public string Description { get; set; } = string.Empty;

    [Column("price", TypeName = "numeric(12,2)")]
    public decimal Price { get; set; }

    [Required]
    [MaxLength(100)]
    [Column("category")]
    public string Category { get; set; } = string.Empty;

    [MaxLength(300)]
    [Column("image")]
    public string Image { get; set; } = string.Empty;

    [Column("is_popular")]
    public bool IsPopular { get; set; }

    [MaxLength(50)]
    [Column("prep_time")]
    public string PrepTime { get; set; } = "10-15 phút";

    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
}

[Table("orders")]
public class Order
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Required]
    [MaxLength(30)]
    [Column("order_code")]
    public string OrderCode { get; set; } = string.Empty;

    [Column("customer_id")]
    public int CustomerId { get; set; }

    [ForeignKey(nameof(CustomerId))]
    public Customer Customer { get; set; } = null!;

    [Column("total_amount", TypeName = "numeric(12,2)")]
    public decimal TotalAmount { get; set; }

    [Required]
    [MaxLength(30)]
    [Column("status")]
    public string Status { get; set; } = "Pending";

    [Column("note")]
    public string Note { get; set; } = string.Empty;

    [MaxLength(30)]
    [Column("dining_type")]
    public string DiningType { get; set; } = "dine_in";

    [MaxLength(30)]
    [Column("table_number")]
    public string TableNumber { get; set; } = string.Empty;

    [MaxLength(30)]
    [Column("payment_method")]
    public string PaymentMethod { get; set; } = "cash";

    [Column("created_at")]
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    [Column("updated_at")]
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();
}

[Table("order_items")]
public class OrderItem
{
    [Key]
    [Column("id")]
    public int Id { get; set; }

    [Column("order_id")]
    public int OrderId { get; set; }

    [ForeignKey(nameof(OrderId))]
    public Order Order { get; set; } = null!;

    [Column("menu_item_id")]
    public int MenuItemId { get; set; }

    [ForeignKey(nameof(MenuItemId))]
    public MenuItem MenuItem { get; set; } = null!;

    [Column("quantity")]
    public int Quantity { get; set; }

    [Column("unit_price", TypeName = "numeric(12,2)")]
    public decimal UnitPrice { get; set; }
}

[Table("app_settings")]
public class AppSetting
{
    [Key]
    [MaxLength(100)]
    [Column("key")]
    public string Key { get; set; } = string.Empty;

    [Column("value")]
    public string Value { get; set; } = string.Empty;

    [Column("updated_at")]
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}

[Table("workday_archives")]
public class WorkdayArchive
{
    [Key]
    [MaxLength(40)]
    [Column("id")]
    public string Id { get; set; } = string.Empty;

    [Required]
    [MaxLength(120)]
    [Column("date_label")]
    public string DateLabel { get; set; } = string.Empty;

    [Column("closed_at")]
    public DateTimeOffset ClosedAt { get; set; } = DateTimeOffset.UtcNow;

    [Column("note")]
    public string Note { get; set; } = string.Empty;

    [Column("total_orders")]
    public int TotalOrders { get; set; }

    [Column("ready_count")]
    public int ReadyCount { get; set; }

    [Column("cancelled_count")]
    public int CancelledCount { get; set; }

    [Column("revenue", TypeName = "numeric(12,2)")]
    public decimal Revenue { get; set; }

    [Column("orders_json")]
    public string OrdersJson { get; set; } = "[]";
}
