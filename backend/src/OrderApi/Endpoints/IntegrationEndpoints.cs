using Microsoft.EntityFrameworkCore;
using OrderApi.Security;
using Shared.Data;
using Shared.Integrations;

namespace OrderApi.Endpoints;

public record UpdateGoogleSheetsConfigRequest(
    bool Enabled,
    string? WebhookUrl,
    bool SyncOnCreate = true,
    bool SyncOnStatusChange = true
);

public record SyncGoogleSheetsRequest(
    string? WebhookUrl = null,
    List<string>? OrderIds = null
);

public static class IntegrationEndpoints
{
    public static void MapIntegrationEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/integrations/google-sheets", async (
            GoogleSheetsSyncService syncService,
            CancellationToken ct) =>
        {
            var config = await syncService.GetConfigAsync(ct);
            return Results.Ok(config);
        })
        .WithName("GetGoogleSheetsConfig");

        app.MapPut("/integrations/google-sheets", async (
            UpdateGoogleSheetsConfigRequest request,
            GoogleSheetsSyncService syncService,
            CancellationToken ct) =>
        {
            var cleanUrl = (request.WebhookUrl ?? string.Empty).Trim();
            if (request.Enabled &&
                (!Uri.TryCreate(cleanUrl, UriKind.Absolute, out var uri) ||
                 (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp)))
            {
                return Results.BadRequest(new
                {
                    message = "Vui lòng nhập đường dẫn Web App URL hợp lệ (https://script.google.com/...).",
                    status = 400
                });
            }

            var saved = await syncService.SaveConfigAsync(new GoogleSheetsConfig
            {
                Enabled = request.Enabled,
                WebhookUrl = cleanUrl,
                SyncOnCreate = request.SyncOnCreate,
                SyncOnStatusChange = request.SyncOnStatusChange
            }, ct);

            return Results.Ok(saved);
        })
        .AddEndpointFilter<KitchenAuthFilter>()
        .WithName("UpdateGoogleSheetsConfig");

        app.MapPost("/integrations/google-sheets/test", async (
            SyncGoogleSheetsRequest request,
            GoogleSheetsSyncService syncService,
            CancellationToken ct) =>
        {
            var result = await syncService.TestWebhookAsync(request.WebhookUrl ?? string.Empty, ct);
            return result.Ok
                ? Results.Ok(result)
                : Results.BadRequest(new { message = result.Message, status = 400, ok = false });
        })
        .AddEndpointFilter<KitchenAuthFilter>()
        .WithName("TestGoogleSheetsWebhook");

        app.MapPost("/integrations/google-sheets/sync", async (
            SyncGoogleSheetsRequest request,
            AppDbContext db,
            GoogleSheetsSyncService syncService,
            CancellationToken ct) =>
        {
            var query = db.Orders
                .AsNoTracking()
                .Include(o => o.Customer)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.MenuItem)
                .AsQueryable();

            if (request.OrderIds is { Count: > 0 })
            {
                var targets = request.OrderIds
                    .Select(id => id.Trim().ToUpperInvariant())
                    .ToList();
                query = query.Where(o => targets.Contains(o.OrderCode.ToUpper()));
            }

            var orders = await query
                .OrderBy(o => o.CreatedAt)
                .ToListAsync(ct);

            if (orders.Count == 0)
            {
                return Results.Ok(new GoogleSheetsSyncResult(true, "Hiện chưa có đơn hàng nào để đẩy lên Google Sheets.", 0));
            }

            var result = await syncService.SyncBatchAsync(orders, request.WebhookUrl, ct);
            return result.Ok
                ? Results.Ok(result)
                : Results.BadRequest(new { message = result.Message, status = 400, ok = false });
        })
        .AddEndpointFilter<KitchenAuthFilter>()
        .WithName("SyncOrdersToGoogleSheets");
    }
}
