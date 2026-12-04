using Microsoft.AspNetCore.SignalR;

namespace NotificationService.Hubs;

public class OrderHub : Hub
{
    public const string KitchenGroup = "kitchen";

    public async Task JoinOrderGroup(string orderId)
    {
        if (string.IsNullOrWhiteSpace(orderId)) return;
        await Groups.AddToGroupAsync(Context.ConnectionId, BuildOrderGroupName(orderId));
    }

    public async Task LeaveOrderGroup(string orderId)
    {
        if (string.IsNullOrWhiteSpace(orderId)) return;
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, BuildOrderGroupName(orderId));
    }

    public async Task JoinKitchenGroup()
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, KitchenGroup);
    }

    public static string BuildOrderGroupName(string orderId) =>
        $"order:{orderId.Trim().ToUpperInvariant()}";
}
