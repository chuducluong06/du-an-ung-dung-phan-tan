namespace Shared.Constants;

public static class OrderStatuses
{
    public const string Pending = "Pending";
    public const string Preparing = "Preparing";
    public const string Ready = "Ready";
    public const string Cancelled = "Cancelled";

    public static bool IsValid(string? status) =>
        status is Pending or Preparing or Ready or Cancelled;

    public static bool CanTransition(string currentStatus, string nextStatus) =>
        (currentStatus, nextStatus) switch
        {
            (Pending, Preparing) => true,
            (Pending, Cancelled) => true,
            (Preparing, Ready) => true,
            (Preparing, Cancelled) => true,
            _ => false
        };
}

public static class KitchenSchedule
{
    public const int OpenHour = 8;   // 08:00
    public const int CloseHour = 22; // 22:00

    public static bool IsWithinWorkingHours(DateTimeOffset? localTime = null)
    {
        var now = localTime ?? DateTimeOffset.Now;
        return now.Hour >= OpenHour && now.Hour < CloseHour;
    }
}

public static class RabbitMqConstants
{
    public const string OrdersExchange = "orders.exchange";
    public const string OrderCreatedRoutingKey = "order.created";
    public const string OrderStatusChangedRoutingKey = "order.status.changed";
    public const string KitchenOrdersQueue = "kitchen.orders.queue";
    public const string KitchenOrdersDeadLetterQueue = "kitchen.orders.dlq";
    public const string NotificationStatusQueue = "notification.order-status.queue";
}
