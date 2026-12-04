using System.Collections.Concurrent;
using System.Net.WebSockets;
using System.Text;

namespace NotificationService.Services;

public class WebSocketConnectionManager
{
    private readonly ConcurrentDictionary<string, ConcurrentDictionary<Guid, WebSocket>> _orderSockets =
        new(StringComparer.OrdinalIgnoreCase);

    private readonly ConcurrentDictionary<Guid, WebSocket> _kitchenSockets = new();

    public Guid AddOrderSocket(string orderId, WebSocket socket)
    {
        var key = NormalizeOrderId(orderId);
        var id = Guid.NewGuid();
        var group = _orderSockets.GetOrAdd(key, _ => new ConcurrentDictionary<Guid, WebSocket>());
        group[id] = socket;
        return id;
    }

    public void RemoveOrderSocket(string orderId, Guid socketId)
    {
        var key = NormalizeOrderId(orderId);
        if (_orderSockets.TryGetValue(key, out var group))
        {
            group.TryRemove(socketId, out _);
            if (group.IsEmpty)
            {
                _orderSockets.TryRemove(key, out _);
            }
        }
    }

    public Guid AddKitchenSocket(WebSocket socket)
    {
        var id = Guid.NewGuid();
        _kitchenSockets[id] = socket;
        return id;
    }

    public void RemoveKitchenSocket(Guid socketId)
    {
        _kitchenSockets.TryRemove(socketId, out _);
    }

    public async Task BroadcastToOrderAsync(string orderId, string jsonPayload, CancellationToken ct = default)
    {
        var key = NormalizeOrderId(orderId);
        if (!_orderSockets.TryGetValue(key, out var group) || group.IsEmpty)
        {
            return;
        }

        await BroadcastGroupAsync(group, jsonPayload, id => RemoveOrderSocket(key, id), ct);
    }

    public async Task BroadcastToKitchenAsync(string jsonPayload, CancellationToken ct = default)
    {
        if (_kitchenSockets.IsEmpty)
        {
            return;
        }

        await BroadcastGroupAsync(_kitchenSockets, jsonPayload, RemoveKitchenSocket, ct);
    }

    private static async Task BroadcastGroupAsync(
        ConcurrentDictionary<Guid, WebSocket> group,
        string jsonPayload,
        Action<Guid> onRemove,
        CancellationToken ct)
    {
        var buffer = Encoding.UTF8.GetBytes(jsonPayload);
        var segment = new ArraySegment<byte>(buffer);

        foreach (var (socketId, socket) in group.ToArray())
        {
            if (socket.State != WebSocketState.Open)
            {
                onRemove(socketId);
                continue;
            }

            try
            {
                await socket.SendAsync(segment, WebSocketMessageType.Text, endOfMessage: true, ct);
            }
            catch
            {
                onRemove(socketId);
            }
        }
    }

    private static string NormalizeOrderId(string orderId) =>
        (orderId ?? string.Empty).Trim().ToUpperInvariant();
}
