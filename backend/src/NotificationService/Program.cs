using System.Net.WebSockets;
using System.Text;
using System.Text.Json;
using NotificationService.Hubs;
using NotificationService.Services;
using NotificationService.Workers;
using Shared.Messaging;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<RabbitMqOptions>(
    builder.Configuration.GetSection(RabbitMqOptions.SectionName));
builder.Services.AddSingleton<WebSocketConnectionManager>();
builder.Services.AddHostedService<NotificationRabbitWorker>();

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:3000", "http://localhost:3080"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

builder.Services.AddSignalR();

var app = builder.Build();

app.UseCors("FrontendPolicy");
app.UseWebSockets(new WebSocketOptions
{
    KeepAliveInterval = TimeSpan.FromSeconds(30)
});

app.MapGet("/health", () => Results.Ok(new
{
    status = "Healthy",
    service = "NotificationService",
    realtime = "SignalR + WebSocket",
    timestamp = DateTimeOffset.UtcNow
}));

app.MapHub<OrderHub>("/hubs/orders");

// WebSocket cho trang theo doi don hang khach hang: /ws/orders/{orderId}
app.MapGet("/ws/orders/{orderId}", async (
    string orderId,
    HttpContext context,
    WebSocketConnectionManager wsManager) =>
{
    if (!context.WebSockets.IsWebSocketRequest)
    {
        context.Response.StatusCode = StatusCodes.Status400BadRequest;
        await context.Response.WriteAsJsonAsync(new { message = "Yeu cau ket noi WebSocket hop le." });
        return;
    }

    using var socket = await context.WebSockets.AcceptWebSocketAsync();
    var socketId = wsManager.AddOrderSocket(orderId, socket);

    try
    {
        var connectedPayload = JsonSerializer.Serialize(new
        {
            @event = "Connected",
            channel = "order",
            order_id = orderId.Trim().ToUpperInvariant()
        });
        await SendTextSafeAsync(socket, connectedPayload, context.RequestAborted);
        await ReceiveUntilClosedAsync(socket, context.RequestAborted);
    }
    finally
    {
        wsManager.RemoveOrderSocket(orderId, socketId);
    }
});

// WebSocket cho Man hinh Bep: /ws/kitchen
app.MapGet("/ws/kitchen", async (
    HttpContext context,
    WebSocketConnectionManager wsManager) =>
{
    if (!context.WebSockets.IsWebSocketRequest)
    {
        context.Response.StatusCode = StatusCodes.Status400BadRequest;
        await context.Response.WriteAsJsonAsync(new { message = "Yeu cau ket noi WebSocket hop le." });
        return;
    }

    using var socket = await context.WebSockets.AcceptWebSocketAsync();
    var socketId = wsManager.AddKitchenSocket(socket);

    try
    {
        var connectedPayload = JsonSerializer.Serialize(new
        {
            @event = "Connected",
            channel = "kitchen"
        });
        await SendTextSafeAsync(socket, connectedPayload, context.RequestAborted);
        await ReceiveUntilClosedAsync(socket, context.RequestAborted);
    }
    finally
    {
        wsManager.RemoveKitchenSocket(socketId);
    }
});

app.Run();

static async Task SendTextSafeAsync(WebSocket socket, string message, CancellationToken ct)
{
    if (socket.State != WebSocketState.Open) return;
    var bytes = Encoding.UTF8.GetBytes(message);
    await socket.SendAsync(new ArraySegment<byte>(bytes), WebSocketMessageType.Text, endOfMessage: true, ct);
}

static async Task ReceiveUntilClosedAsync(WebSocket socket, CancellationToken ct)
{
    var buffer = new byte[1024 * 2];
    while (socket.State == WebSocketState.Open && !ct.IsCancellationRequested)
    {
        try
        {
            var result = await socket.ReceiveAsync(new ArraySegment<byte>(buffer), ct);
            if (result.MessageType == WebSocketMessageType.Close)
            {
                if (socket.State == WebSocketState.CloseReceived)
                {
                    await socket.CloseAsync(WebSocketCloseStatus.NormalClosure, "Closed by client", CancellationToken.None);
                }
                break;
            }
        }
        catch (OperationCanceledException)
        {
            break;
        }
        catch (WebSocketException)
        {
            break;
        }
    }
}
