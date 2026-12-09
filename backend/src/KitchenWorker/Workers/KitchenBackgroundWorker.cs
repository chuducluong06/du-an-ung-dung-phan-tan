using System.Collections.Concurrent;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using RabbitMQ.Client;
using RabbitMQ.Client.Events;
using Shared.Constants;
using Shared.Data;
using Shared.Events;
using Shared.Integrations;
using Shared.Messaging;

namespace KitchenWorker.Workers;

public class KitchenBackgroundWorker : BackgroundService
{
    private const int MaxDeliveryAttempts = 3;
    private readonly ConcurrentDictionary<string, int> _retryCounts = new();

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IRabbitMqPublisher _publisher;
    private readonly GoogleSheetsSyncService _sheetsSync;
    private readonly RabbitMqOptions _rabbitOptions;
    private readonly IConfiguration _configuration;
    private readonly ILogger<KitchenBackgroundWorker> _logger;

    public KitchenBackgroundWorker(
        IServiceScopeFactory scopeFactory,
        IRabbitMqPublisher publisher,
        GoogleSheetsSyncService sheetsSync,
        IOptions<RabbitMqOptions> rabbitOptions,
        IConfiguration configuration,
        ILogger<KitchenBackgroundWorker> logger)
    {
        _scopeFactory = scopeFactory;
        _publisher = publisher;
        _sheetsSync = sheetsSync;
        _rabbitOptions = rabbitOptions.Value;
        _configuration = configuration;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("KitchenWorker (.NET 10) da khoi dong. Dang ket noi RabbitMQ...");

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

                // Khai báo Exchange & Queue bền vững (durable)
                await channel.ExchangeDeclareAsync(
                    exchange: RabbitMqConstants.OrdersExchange,
                    type: ExchangeType.Topic,
                    durable: true,
                    autoDelete: false,
                    cancellationToken: stoppingToken
                );

                await channel.QueueDeclareAsync(
                    queue: RabbitMqConstants.KitchenOrdersQueue,
                    durable: true,
                    exclusive: false,
                    autoDelete: false,
                    cancellationToken: stoppingToken
                );

                // Hàng đợi Dead-Letter (DLQ) lưu các message lỗi quá số lần thử tối đa để không chặn FIFO
                await channel.QueueDeclareAsync(
                    queue: RabbitMqConstants.KitchenOrdersDeadLetterQueue,
                    durable: true,
                    exclusive: false,
                    autoDelete: false,
                    cancellationToken: stoppingToken
                );

                await channel.QueueBindAsync(
                    queue: RabbitMqConstants.KitchenOrdersQueue,
                    exchange: RabbitMqConstants.OrdersExchange,
                    routingKey: RabbitMqConstants.OrderCreatedRoutingKey,
                    cancellationToken: stoppingToken
                );

                // Xử lý tuần tự từng đơn (FIFO)
                await channel.BasicQosAsync(prefetchSize: 0, prefetchCount: 1, global: false, cancellationToken: stoppingToken);

                var consumer = new AsyncEventingBasicConsumer(channel);
                consumer.ReceivedAsync += async (_, ea) =>
                {
                    var rawBody = Encoding.UTF8.GetString(ea.Body.ToArray());
                    _logger.LogInformation("KitchenWorker nhan message tu RabbitMQ: {Payload}", rawBody);

                    try
                    {
                        var evt = JsonSerializer.Deserialize<OrderCreatedEvent>(rawBody);
                        if (evt is null || string.IsNullOrWhiteSpace(evt.OrderId))
                        {
                            _logger.LogWarning("Message khong hop le, bo qua va ACK: {Payload}", rawBody);
                            await channel.BasicAckAsync(ea.DeliveryTag, multiple: false, stoppingToken);
                            return;
                        }

                        await ProcessOrderAsync(evt.OrderId, stoppingToken);
                        _retryCounts.TryRemove(evt.OrderId, out int _);

                        // Chỉ ACK sau khi xử lý và cập nhật Database thành công
                        await channel.BasicAckAsync(ea.DeliveryTag, multiple: false, stoppingToken);
                    }
                    catch (Exception ex)
                    {
                        var retryKey = rawBody.Length > 120 ? rawBody[..120] : rawBody;
                        var attempts = _retryCounts.AddOrUpdate(retryKey, 1, (_, count) => count + 1);

                        if (attempts >= MaxDeliveryAttempts)
                        {
                            _retryCounts.TryRemove(retryKey, out int _);
                            _logger.LogError(
                                ex,
                                "Message loi {Attempts} lan lien tiep -> Chuyen sang Dead-Letter Queue '{Dlq}'.",
                                attempts,
                                RabbitMqConstants.KitchenOrdersDeadLetterQueue
                            );

                            var dlqPayload = JsonSerializer.Serialize(new
                            {
                                originalPayload = rawBody,
                                error = ex.Message,
                                attempts,
                                failedAt = DateTimeOffset.UtcNow
                            });
                            var dlqProps = new BasicProperties { Persistent = true, ContentType = "application/json" };
                            await channel.BasicPublishAsync(
                                exchange: string.Empty,
                                routingKey: RabbitMqConstants.KitchenOrdersDeadLetterQueue,
                                mandatory: false,
                                basicProperties: dlqProps,
                                body: Encoding.UTF8.GetBytes(dlqPayload),
                                cancellationToken: stoppingToken
                            );
                            await channel.BasicAckAsync(ea.DeliveryTag, multiple: false, stoppingToken);
                        }
                        else
                        {
                            _logger.LogError(
                                ex,
                                "Loi xu ly don hang (lan {Attempt}/{Max}). Requeue lai message.",
                                attempts,
                                MaxDeliveryAttempts
                            );
                            await channel.BasicNackAsync(ea.DeliveryTag, multiple: false, requeue: true, stoppingToken);
                            await Task.Delay(TimeSpan.FromSeconds(2), stoppingToken);
                        }
                    }
                };

                await channel.BasicConsumeAsync(
                    queue: RabbitMqConstants.KitchenOrdersQueue,
                    autoAck: false,
                    consumer: consumer,
                    cancellationToken: stoppingToken
                );

                _logger.LogInformation(
                    "KitchenWorker dang lang nghe hang doi '{Queue}' tai {Host}:{Port}.",
                    RabbitMqConstants.KitchenOrdersQueue,
                    _rabbitOptions.Host,
                    _rabbitOptions.Port
                );

                // Giữ kết nối đến khi có yêu cầu dừng hoặc kết nối bị đóng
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
                _logger.LogWarning(ex, "Khong the ket noi RabbitMQ ({Host}:{Port}). Thu lai sau 5 giay...", _rabbitOptions.Host, _rabbitOptions.Port);
                await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
            }
            finally
            {
                if (channel is not null) await channel.DisposeAsync();
                if (connection is not null) await connection.DisposeAsync();
            }
        }
    }

    private async Task ProcessOrderAsync(string orderCode, CancellationToken ct)
    {
        var autoProcess = _configuration.GetValue<bool>("KitchenWorker:AutoProcess", true);
        var acceptDelaySeconds = Math.Max(0, _configuration.GetValue<int>("KitchenWorker:SimulatedAcceptDelaySeconds", 4));
        var cookSeconds = Math.Max(1, _configuration.GetValue<int>("KitchenWorker:SimulatedCookSeconds", 8));

        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var order = await db.Orders
            .Include(o => o.Customer)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.MenuItem)
            .FirstOrDefaultAsync(o => o.OrderCode == orderCode, ct);

        if (order is null)
        {
            _logger.LogWarning("Khong tim thay don {OrderCode} trong PostgreSQL.", orderCode);
            return;
        }

        // Idempotent check: chỉ xử lý đơn đang ở trạng thái Pending
        if (order.Status != OrderStatuses.Pending)
        {
            _logger.LogInformation("Don {OrderCode} hien dang o trang thai '{Status}', bo qua xu ly lap.", order.OrderCode, order.Status);
            return;
        }

        var itemSummary = string.Join(", ", order.OrderItems.Select(i => $"{i.Quantity}x {i.MenuItem?.Name ?? $"#{i.MenuItemId}"}"));
        _logger.LogInformation(
            "Bep tiep nhan don {OrderCode} | Khach: {Customer} | Mon: {Items}",
            order.OrderCode,
            order.Customer?.Name,
            itemSummary
        );

        if (!autoProcess)
        {
            _logger.LogInformation("Che do thu cong (AutoProcess=false): giu don {OrderCode} o trang thai Pending cho dau bep thao tac.", order.OrderCode);
            return;
        }

        // Chờ ngắn để màn hình Bếp kịp hiển thị trạng thái Đơn mới (Pending) hoặc cho phép bếp thao tác trước
        if (acceptDelaySeconds > 0)
        {
            await Task.Delay(TimeSpan.FromSeconds(acceptDelaySeconds), ct);
            await db.Entry(order).ReloadAsync(ct);
            if (order.Status != OrderStatuses.Pending)
            {
                _logger.LogInformation("Don {OrderCode} da duoc xu ly thu cong sang '{Status}', bo qua auto-accept.", order.OrderCode, order.Status);
                return;
            }
        }

        // Bước 1: Chuyển sang Preparing
        order.Status = OrderStatuses.Preparing;
        order.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);

        _logger.LogInformation("Cap nhat don {OrderCode} -> Preparing.", order.OrderCode);
        await PublishStatusEventSafeAsync(order.OrderCode, OrderStatuses.Preparing, order.UpdatedAt, ct);
        _ = _sheetsSync.TriggerOrderSyncInBackgroundAsync(order.OrderCode, "status");

        // Giả lập thời gian chế biến tại bếp
        await Task.Delay(TimeSpan.FromSeconds(cookSeconds), ct);

        // Kiểm tra lại trạng thái mới nhất từ DB (phòng trường hợp bếp đã bấm Hủy trong lúc đang nấu)
        await db.Entry(order).ReloadAsync(ct);
        if (order.Status != OrderStatuses.Preparing)
        {
            _logger.LogInformation("Don {OrderCode} da doi sang '{Status}' trong luc dang che bien, dung xu ly tu dong.", order.OrderCode, order.Status);
            return;
        }

        // Bước 2: Chuyển sang Ready
        order.Status = OrderStatuses.Ready;
        order.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);

        _logger.LogInformation("Hoan thanh don {OrderCode} -> Ready.", order.OrderCode);
        await PublishStatusEventSafeAsync(order.OrderCode, OrderStatuses.Ready, order.UpdatedAt, ct);
        _ = _sheetsSync.TriggerOrderSyncInBackgroundAsync(order.OrderCode, "status");
    }

    private async Task PublishStatusEventSafeAsync(string orderCode, string status, DateTimeOffset occurredAt, CancellationToken ct)
    {
        try
        {
            await _publisher.PublishOrderStatusChangedAsync(new OrderStatusChangedEvent
            {
                OrderId = orderCode,
                Status = status,
                OccurredAt = occurredAt
            }, ct);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Khong the phat su kien OrderStatusChanged cho don {OrderCode} ({Status}).", orderCode, status);
        }
    }
}
