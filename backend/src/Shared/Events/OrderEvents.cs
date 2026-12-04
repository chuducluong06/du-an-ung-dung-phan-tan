using System.Text.Json.Serialization;

namespace Shared.Events;

public record OrderCreatedEvent
{
    [JsonPropertyName("event")]
    public string Event { get; init; } = "OrderCreated";

    [JsonPropertyName("order_id")]
    public string OrderId { get; init; } = string.Empty;

    [JsonPropertyName("created_at")]
    public DateTimeOffset CreatedAt { get; init; } = DateTimeOffset.UtcNow;
}

public record OrderStatusChangedEvent
{
    [JsonPropertyName("event")]
    public string Event { get; init; } = "OrderStatusChanged";

    [JsonPropertyName("order_id")]
    public string OrderId { get; init; } = string.Empty;

    [JsonPropertyName("status")]
    public string Status { get; init; } = string.Empty;

    [JsonPropertyName("occurred_at")]
    public DateTimeOffset OccurredAt { get; init; } = DateTimeOffset.UtcNow;
}
