using System.Text.Json.Serialization;
using Shared.Entities;

namespace OrderApi.Dtos;

public record MenuItemDto(
    int Id,
    string Name,
    string Description,
    decimal Price,
    string Category,
    string Image,
    bool IsPopular,
    string PrepTime
);

public record CustomerRequest(
    string Name,
    string Phone
);

public record CreateOrderItemRequest
{
    [JsonPropertyName("menu_item_id")]
    public int MenuItemId { get; init; }

    [JsonPropertyName("quantity")]
    public int Quantity { get; init; }
}

public record CreateOrderRequest(
    CustomerRequest? Customer,
    List<CreateOrderItemRequest>? Items,
    string? Note,
    string? DiningType,
    string? TableNumber,
    string? PaymentMethod
);

public record UpdateOrderStatusRequest(
    string? Status
);

public record OrderItemResponse(
    [property: JsonPropertyName("menu_item_id")] int MenuItemId,
    int Id,
    string Name,
    decimal Price,
    int Quantity,
    string Category,
    string Image
);

public record CustomerResponse(
    string Name,
    string Phone
);

public record OrderResponse(
    string Id,
    CustomerResponse Customer,
    List<OrderItemResponse> Items,
    decimal Total,
    string Note,
    string DiningType,
    string TableNumber,
    string PaymentMethod,
    string Status,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt
)
{
    public static OrderResponse FromEntity(Order order) => new(
        Id: order.OrderCode,
        Customer: new CustomerResponse(
            order.Customer?.Name ?? string.Empty,
            order.Customer?.Phone ?? string.Empty
        ),
        Items: order.OrderItems.Select(oi => new OrderItemResponse(
            MenuItemId: oi.MenuItemId,
            Id: oi.MenuItemId,
            Name: oi.MenuItem?.Name ?? $"Món #{oi.MenuItemId}",
            Price: oi.UnitPrice,
            Quantity: oi.Quantity,
            Category: oi.MenuItem?.Category ?? string.Empty,
            Image: oi.MenuItem?.Image ?? string.Empty
        )).ToList(),
        Total: order.TotalAmount,
        Note: order.Note,
        DiningType: order.DiningType,
        TableNumber: order.TableNumber,
        PaymentMethod: order.PaymentMethod,
        Status: order.Status,
        CreatedAt: order.CreatedAt,
        UpdatedAt: order.UpdatedAt
    );
}
