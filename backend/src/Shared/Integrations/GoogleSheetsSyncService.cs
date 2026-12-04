using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Shared.Data;
using Shared.Entities;

namespace Shared.Integrations;

public class GoogleSheetsConfig
{
    [JsonPropertyName("enabled")]
    public bool Enabled { get; set; }

    [JsonPropertyName("webhookUrl")]
    public string WebhookUrl { get; set; } = string.Empty;

    [JsonPropertyName("syncOnCreate")]
    public bool SyncOnCreate { get; set; } = true;

    [JsonPropertyName("syncOnStatusChange")]
    public bool SyncOnStatusChange { get; set; } = true;

    [JsonPropertyName("lastSyncAt")]
    public DateTimeOffset? LastSyncAt { get; set; }

    [JsonPropertyName("lastSyncStatus")]
    public string LastSyncStatus { get; set; } = string.Empty;

    [JsonPropertyName("lastSyncMessage")]
    public string LastSyncMessage { get; set; } = string.Empty;
}

public record GoogleSheetsSyncResult(
    [property: JsonPropertyName("ok")] bool Ok,
    [property: JsonPropertyName("message")] string Message,
    [property: JsonPropertyName("syncedCount")] int SyncedCount = 0
);

public class GoogleSheetsSyncService
{
    private const string SettingKey = "google_sheets_config";

    private static readonly HttpClient SharedHttpClient = new(new SocketsHttpHandler
    {
        PooledConnectionLifetime = TimeSpan.FromMinutes(2),
        AllowAutoRedirect = true
    })
    {
        Timeout = TimeSpan.FromSeconds(12)
    };

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IConfiguration _configuration;
    private readonly ILogger<GoogleSheetsSyncService> _logger;

    public GoogleSheetsSyncService(
        IServiceScopeFactory scopeFactory,
        IConfiguration configuration,
        ILogger<GoogleSheetsSyncService> logger)
    {
        _scopeFactory = scopeFactory;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<GoogleSheetsConfig> GetConfigAsync(CancellationToken ct = default)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var config = await ReadConfigInternalAsync(db, ct);
        return config;
    }

    public async Task<GoogleSheetsConfig> SaveConfigAsync(GoogleSheetsConfig input, CancellationToken ct = default)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var existing = await ReadConfigInternalAsync(db, ct);
        var updated = new GoogleSheetsConfig
        {
            Enabled = input.Enabled,
            WebhookUrl = (input.WebhookUrl ?? string.Empty).Trim(),
            SyncOnCreate = input.SyncOnCreate,
            SyncOnStatusChange = input.SyncOnStatusChange,
            LastSyncAt = existing.LastSyncAt,
            LastSyncStatus = existing.LastSyncStatus,
            LastSyncMessage = existing.LastSyncMessage
        };

        await WriteConfigInternalAsync(db, updated, ct);
        return updated;
    }

    public Task TriggerOrderSyncInBackgroundAsync(string orderCode, string action)
    {
        return Task.Run(async () =>
        {
            try
            {
                await SyncOrderIfEnabledAsync(orderCode, action, CancellationToken.None);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Loi nen khi dong bo don {OrderCode} len Google Sheets.", orderCode);
            }
        });
    }

    public async Task SyncOrderIfEnabledAsync(string orderCode, string action, CancellationToken ct = default)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var config = await ReadConfigInternalAsync(db, ct);
        if (!config.Enabled || string.IsNullOrWhiteSpace(config.WebhookUrl))
        {
            return;
        }

        if (string.Equals(action, "order", StringComparison.OrdinalIgnoreCase) && !config.SyncOnCreate)
        {
            return;
        }

        if (string.Equals(action, "status", StringComparison.OrdinalIgnoreCase) && !config.SyncOnStatusChange)
        {
            return;
        }

        var order = await db.Orders
            .AsNoTracking()
            .Include(o => o.Customer)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.MenuItem)
            .FirstOrDefaultAsync(o => o.OrderCode == orderCode, ct);

        if (order is null) return;

        var payload = new
        {
            action,
            @event = string.Equals(action, "order", StringComparison.OrdinalIgnoreCase)
                ? "OrderCreated"
                : "OrderStatusChanged",
            order = MapOrderPayload(order)
        };

        var result = await PostToWebhookAsync(config.WebhookUrl, payload, ct);
        config.LastSyncAt = DateTimeOffset.UtcNow;
        config.LastSyncStatus = result.Ok ? "ok" : "error";
        config.LastSyncMessage = result.Ok
            ? $"Đã đồng bộ đơn {order.OrderCode} ({order.Status})"
            : result.Message;
        await WriteConfigInternalAsync(db, config, ct);
    }

    public async Task<GoogleSheetsSyncResult> TestWebhookAsync(string webhookUrl, CancellationToken ct = default)
    {
        var cleanUrl = (webhookUrl ?? string.Empty).Trim();
        if (!IsValidHttpUrl(cleanUrl))
        {
            return new GoogleSheetsSyncResult(false, "Đường dẫn Web App URL không hợp lệ (cần bắt đầu bằng https://).");
        }

        return await PostToWebhookAsync(cleanUrl, new { action = "ping" }, ct);
    }

    public async Task<GoogleSheetsSyncResult> SyncBatchAsync(
        IReadOnlyList<Order> orders,
        string? overrideWebhookUrl = null,
        CancellationToken ct = default)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var config = await ReadConfigInternalAsync(db, ct);

        var targetUrl = string.IsNullOrWhiteSpace(overrideWebhookUrl)
            ? config.WebhookUrl
            : overrideWebhookUrl.Trim();

        if (!IsValidHttpUrl(targetUrl))
        {
            return new GoogleSheetsSyncResult(false, "Chưa cấu hình Google Apps Script Web App URL hợp lệ.");
        }

        var payload = new
        {
            action = "sync_batch",
            orders = orders.Select(MapOrderPayload).ToList()
        };

        var result = await PostToWebhookAsync(targetUrl, payload, ct);

        config.LastSyncAt = DateTimeOffset.UtcNow;
        config.LastSyncStatus = result.Ok ? "ok" : "error";
        config.LastSyncMessage = result.Ok
            ? $"Đã đẩy {orders.Count} đơn hàng lên Google Sheets"
            : result.Message;
        await WriteConfigInternalAsync(db, config, ct);

        return result with { SyncedCount = result.Ok ? orders.Count : 0 };
    }

    private async Task<GoogleSheetsSyncResult> PostToWebhookAsync(string webhookUrl, object payload, CancellationToken ct)
    {
        try
        {
            var json = JsonSerializer.Serialize(payload);
            using var content = new StringContent(json, Encoding.UTF8, "text/plain");
            using var response = await SharedHttpClient.PostAsync(webhookUrl, content, ct);
            var body = await response.Content.ReadAsStringAsync(ct);

            if (!response.IsSuccessStatusCode)
            {
                return new GoogleSheetsSyncResult(
                    false,
                    $"Google Apps Script trả về mã lỗi {(int)response.StatusCode}."
                );
            }

            if (!string.IsNullOrWhiteSpace(body))
            {
                try
                {
                    using var doc = JsonDocument.Parse(body);
                    if (doc.RootElement.TryGetProperty("ok", out var okProp) && okProp.ValueKind == JsonValueKind.False)
                    {
                        var msg = doc.RootElement.TryGetProperty("message", out var msgProp)
                            ? msgProp.GetString()
                            : "Apps Script từ chối dữ liệu.";
                        return new GoogleSheetsSyncResult(false, msg ?? "Đồng bộ thất bại.");
                    }
                    if (doc.RootElement.TryGetProperty("message", out var successMsg) &&
                        successMsg.ValueKind == JsonValueKind.String &&
                        !string.IsNullOrWhiteSpace(successMsg.GetString()))
                    {
                        return new GoogleSheetsSyncResult(true, successMsg.GetString()!);
                    }
                }
                catch
                {
                    // Trường hợp Apps Script trả về text/HTML redirect thông thường khi deploy chưa chọn JSON
                }
            }

            return new GoogleSheetsSyncResult(true, "Đã gửi dữ liệu sang Google Sheets thành công!");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Khong the gui du lieu toi Google Sheets Webhook.");
            return new GoogleSheetsSyncResult(false, $"Không thể kết nối Google Sheets: {ex.Message}");
        }
    }

    private async Task<GoogleSheetsConfig> ReadConfigInternalAsync(AppDbContext db, CancellationToken ct)
    {
        var envUrl = (_configuration["GoogleSheets:WebhookUrl"] ?? string.Empty).Trim();
        var record = await db.AppSettings.AsNoTracking().FirstOrDefaultAsync(s => s.Key == SettingKey, ct);

        if (record is null || string.IsNullOrWhiteSpace(record.Value))
        {
            return new GoogleSheetsConfig
            {
                Enabled = !string.IsNullOrWhiteSpace(envUrl),
                WebhookUrl = envUrl,
                SyncOnCreate = true,
                SyncOnStatusChange = true
            };
        }

        try
        {
            var parsed = JsonSerializer.Deserialize<GoogleSheetsConfig>(record.Value);
            if (parsed is not null)
            {
                if (string.IsNullOrWhiteSpace(parsed.WebhookUrl) && !string.IsNullOrWhiteSpace(envUrl))
                {
                    parsed.WebhookUrl = envUrl;
                }
                return parsed;
            }
        }
        catch
        {
            // Bỏ qua lỗi JSON cũ
        }

        return new GoogleSheetsConfig();
    }

    private static async Task WriteConfigInternalAsync(AppDbContext db, GoogleSheetsConfig config, CancellationToken ct)
    {
        var json = JsonSerializer.Serialize(config);
        var record = await db.AppSettings.FirstOrDefaultAsync(s => s.Key == SettingKey, ct);
        if (record is null)
        {
            db.AppSettings.Add(new AppSetting
            {
                Key = SettingKey,
                Value = json,
                UpdatedAt = DateTimeOffset.UtcNow
            });
        }
        else
        {
            record.Value = json;
            record.UpdatedAt = DateTimeOffset.UtcNow;
        }

        await db.SaveChangesAsync(ct);
    }

    private static object MapOrderPayload(Order order) => new
    {
        id = order.OrderCode,
        customer = new
        {
            name = order.Customer?.Name ?? string.Empty,
            phone = order.Customer?.Phone ?? string.Empty
        },
        items = order.OrderItems.Select(oi => new
        {
            menu_item_id = oi.MenuItemId,
            id = oi.MenuItemId,
            name = oi.MenuItem?.Name ?? $"Món #{oi.MenuItemId}",
            price = oi.UnitPrice,
            quantity = oi.Quantity
        }).ToList(),
        total = order.TotalAmount,
        note = order.Note,
        diningType = order.DiningType,
        tableNumber = order.TableNumber,
        paymentMethod = order.PaymentMethod,
        status = order.Status,
        createdAt = order.CreatedAt,
        updatedAt = order.UpdatedAt
    };

    private static bool IsValidHttpUrl(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) &&
        (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);
}
