using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using RabbitMQ.Client;
using Shared.Constants;
using Shared.Events;

namespace Shared.Messaging;

public interface IRabbitMqPublisher
{
    Task PublishOrderCreatedAsync(OrderCreatedEvent message, CancellationToken ct = default);
    Task PublishOrderStatusChangedAsync(OrderStatusChangedEvent message, CancellationToken ct = default);
}

public class RabbitMqPublisher : IRabbitMqPublisher, IAsyncDisposable
{
    private readonly RabbitMqOptions _options;
    private readonly ILogger<RabbitMqPublisher> _logger;
    private readonly SemaphoreSlim _connectionLock = new(1, 1);

    private IConnection? _connection;
    private IChannel? _channel;

    public RabbitMqPublisher(
        IOptions<RabbitMqOptions> options,
        ILogger<RabbitMqPublisher> logger)
    {
        _options = options.Value;
        _logger = logger;
    }

    private async Task<IChannel> EnsureChannelAsync(CancellationToken ct)
    {
        if (_connection is { IsOpen: true } && _channel is { IsOpen: true })
        {
            return _channel;
        }

        await _connectionLock.WaitAsync(ct);
        try
        {
            if (_connection is { IsOpen: true } && _channel is { IsOpen: true })
            {
                return _channel;
            }

            if (_channel is not null)
            {
                await _channel.DisposeAsync();
                _channel = null;
            }
            if (_connection is not null)
            {
                await _connection.DisposeAsync();
                _connection = null;
            }

            var factory = new ConnectionFactory
            {
                HostName = _options.Host,
                Port = _options.Port,
                UserName = _options.Username,
                Password = _options.Password,
                AutomaticRecoveryEnabled = true
            };

            _connection = await factory.CreateConnectionAsync(ct);
            _channel = await _connection.CreateChannelAsync(cancellationToken: ct);

            // Khai báo Topic Exchange & 2 Queue bền vững (durable)
            await _channel.ExchangeDeclareAsync(
                exchange: RabbitMqConstants.OrdersExchange,
                type: ExchangeType.Topic,
                durable: true,
                autoDelete: false,
                cancellationToken: ct
            );

            await _channel.QueueDeclareAsync(
                queue: RabbitMqConstants.KitchenOrdersQueue,
                durable: true,
                exclusive: false,
                autoDelete: false,
                cancellationToken: ct
            );
            await _channel.QueueBindAsync(
                queue: RabbitMqConstants.KitchenOrdersQueue,
                exchange: RabbitMqConstants.OrdersExchange,
                routingKey: RabbitMqConstants.OrderCreatedRoutingKey,
                cancellationToken: ct
            );

            await _channel.QueueDeclareAsync(
                queue: RabbitMqConstants.NotificationStatusQueue,
                durable: true,
                exclusive: false,
                autoDelete: false,
                cancellationToken: ct
            );
            await _channel.QueueBindAsync(
                queue: RabbitMqConstants.NotificationStatusQueue,
                exchange: RabbitMqConstants.OrdersExchange,
                routingKey: RabbitMqConstants.OrderStatusChangedRoutingKey,
                cancellationToken: ct
            );

            _logger.LogInformation(
                "Ket noi RabbitMQ thanh cong ({Host}:{Port}) va khai bao Exchange '{Exchange}'.",
                _options.Host,
                _options.Port,
                RabbitMqConstants.OrdersExchange
            );

            return _channel;
        }
        finally
        {
            _connectionLock.Release();
        }
    }

    private async Task PublishAsync<T>(string routingKey, T payload, CancellationToken ct)
    {
        var channel = await EnsureChannelAsync(ct);
        var json = JsonSerializer.Serialize(payload);
        var body = Encoding.UTF8.GetBytes(json);

        var props = new BasicProperties
        {
            ContentType = "application/json",
            DeliveryMode = DeliveryModes.Persistent,
            Timestamp = new AmqpTimestamp(DateTimeOffset.UtcNow.ToUnixTimeSeconds())
        };

        await channel.BasicPublishAsync(
            exchange: RabbitMqConstants.OrdersExchange,
            routingKey: routingKey,
            mandatory: false,
            basicProperties: props,
            body: body,
            cancellationToken: ct
        );

        _logger.LogInformation(
            "Da phat su kien RabbitMQ | RoutingKey: {RoutingKey} | Payload: {Payload}",
            routingKey,
            json
        );
    }

    public Task PublishOrderCreatedAsync(OrderCreatedEvent message, CancellationToken ct = default) =>
        PublishAsync(RabbitMqConstants.OrderCreatedRoutingKey, message, ct);

    public Task PublishOrderStatusChangedAsync(OrderStatusChangedEvent message, CancellationToken ct = default) =>
        PublishAsync(RabbitMqConstants.OrderStatusChangedRoutingKey, message, ct);

    public async ValueTask DisposeAsync()
    {
        if (_channel is not null) await _channel.DisposeAsync();
        if (_connection is not null) await _connection.DisposeAsync();
        _connectionLock.Dispose();
    }
}
