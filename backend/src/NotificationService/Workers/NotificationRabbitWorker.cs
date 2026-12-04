using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;
using NotificationService.Hubs;
using NotificationService.Services;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using Shared.Constants;
using Shared.Events;
using Shared.Messaging;

namespace NotificationService.Workers;

public class NotificationRabbitWorker : BackgroundService
{
    private readonly WebSocketConnectionManager _wsManager;
    private readonly IHubContext<OrderHub> _hubContext;
    private readonly RabbitMqOptions _rabbitOptions;
    private readonly ILogger<NotificationRabbitWorker> _logger;

    public NotificationRabbitWorker(
        WebSocketConnectionManager wsManager,
        IHubContext<OrderHub> hubContext,
        IOptions<RabbitMqOptions> rabbitOptions,
        ILogger<NotificationRabbitWorker> logger)
    {
        _wsManager = wsManager;
        _hubContext = hubContext;
        _rabbitOptions = rabbitOptions.Value;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("NotificationService (.NET 10) da khoi dong. Dang ket noi RabbitMQ...");

        while (!stoppingToken.IsCancellationRequested)
        {
            IConnection? connection = null;
            IChannel? channel = null;

            try
            {
                var factory = new ConnectionFactory
                {
                    HostName = _rabbitOptions.Host,
                    Port = _rabbitOptions.Port,
                    UserName = _rabbitOptions.Username,
                    Password = _rabbitOptions.Password,
                    AutomaticRecoveryEnabled = true
                };

                connection = await factory.CreateConnectionAsync(stoppingToken);
                channel = await connection.CreateChannelAsync(cancellationToken: stoppingToken);

                await channel.ExchangeDeclareAsync(
                    exchange: RabbitMqConstants.OrdersExchange,
                    type: ExchangeType.Topic,
                    durable: true,
                    autoDelete: false,
                    cancellationToken: stoppingToken
                );

                await channel.QueueDeclareAsync(
                    queue: RabbitMqConstants.NotificationStatusQueue,
                    durable: true,
                    exclusive: false,
                    autoDelete: false,
                    cancellationToken: stoppingToken
                );

                await channel.QueueBindAsync(
                    queue: RabbitMqConstants.NotificationStatusQueue,
                    exchange: RabbitMqConstants.OrdersExchange,
                    routingKey: RabbitMqConstants.OrderStatusChangedRoutingKey,
                    cancellationToken: stoppingToken
                );

                await channel.QueueBindAsync(
                    queue: RabbitMqConstants.NotificationStatusQueue,
                    exchange: RabbitMqConstants.OrdersExchange,
                    routingKey: RabbitMqConstants.OrderCreatedRoutingKey,
                    cancellationToken: stoppingToken
                );

                var consumer = new AsyncEventingBasicConsumer(channel);
                consumer.ReceivedAsync += async (_, ea) =>
                {
                    var rawBody = Encoding.UTF8.GetString(ea.Body.ToArray());
                    var routingKey = ea.RoutingKey;

                    try
                    {
                        await HandleMessageAsync(routingKey, rawBody, stoppingToken);
                        await channel.BasicAckAsync(ea.DeliveryTag, multiple: false, stoppingToken);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Loi xu ly message tu RabbitMQ ({RoutingKey}). Requeue lai message.", routingKey);
                        await channel.BasicNackAsync(ea.DeliveryTag, multiple: false, requeue: true, stoppingToken);
                        await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
                    }
                };

                await channel.BasicConsumeAsync(
                    queue: RabbitMqConstants.NotificationStatusQueue,
                    autoAck: false,
                    consumer: consumer,
                    cancellationToken: stoppingToken
                );

                _logger.LogInformation(
                    "NotificationService dang lang nghe hang doi '{Queue}' tai {Host}:{Port}.",
                    RabbitMqConstants.NotificationStatusQueue,
                    _rabbitOptions.Host,
                    _rabbitOptions.Port
                );

                while (!stoppingToken.IsCancellationRequested && connection.IsOpen && channel.IsOpen)
                {
                    await Task.Delay(TimeSpan.FromSeconds(3), stoppingToken);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(
                    ex,
                    "Khong the ket noi RabbitMQ ({Host}:{Port}). Thu lai sau 5 giay...",
                    _rabbitOptions.Host,
                    _rabbitOptions.Port
                );
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
            finally
            {
                if (channel is not null) await channel.DisposeAsync();
                if (connection is not null) await connection.DisposeAsync();
            }
        }
    }

    private async Task HandleMessageAsync(string routingKey, string rawBody, CancellationToken ct)
    {
        if (string.Equals(routingKey, RabbitMqConstants.OrderCreatedRoutingKey, StringComparison.OrdinalIgnoreCase))
        {
            var createdEvt = JsonSerializer.Deserialize<OrderCreatedEvent>(rawBody);
            if (createdEvt is null || string.IsNullOrWhiteSpace(createdEvt.OrderId))
            {
                _logger.LogWarning("OrderCreatedEvent khong hop le: {Payload}", rawBody);
                return;
            }

            var payloadObj = new
            {
                @event = "OrderCreated",
                order_id = createdEvt.OrderId,
                status = OrderStatuses.Pending,
                occurred_at = createdEvt.CreatedAt
            };
            var jsonPayload = JsonSerializer.Serialize(payloadObj);

            await _wsManager.BroadcastToKitchenAsync(jsonPayload, ct);
            await _hubContext.Clients.Group(OrderHub.KitchenGroup).SendAsync("OrderCreated", payloadObj, ct);

            _logger.LogInformation("Da phat realtime OrderCreated cho don {OrderId}.", createdEvt.OrderId);
            return;
        }

        var statusEvt = JsonSerializer.Deserialize<OrderStatusChangedEvent>(rawBody);
        if (statusEvt is null || string.IsNullOrWhiteSpace(statusEvt.OrderId))
        {
            _logger.LogWarning("OrderStatusChangedEvent khong hop le: {Payload}", rawBody);
            return;
        }

        var statusJson = JsonSerializer.Serialize(statusEvt);

        await _wsManager.BroadcastToOrderAsync(statusEvt.OrderId, statusJson, ct);
        await _wsManager.BroadcastToKitchenAsync(statusJson, ct);

        await _hubContext.Clients.Group(OrderHub.BuildOrderGroupName(statusEvt.OrderId))
            .SendAsync("OrderStatusChanged", statusEvt, ct);
        await _hubContext.Clients.Group(OrderHub.KitchenGroup)
            .SendAsync("OrderStatusChanged", statusEvt, ct);

        _logger.LogInformation(
            "Da phat realtime OrderStatusChanged: {OrderId} -> {Status}.",
            statusEvt.OrderId,
            statusEvt.Status
        );
    }
}
