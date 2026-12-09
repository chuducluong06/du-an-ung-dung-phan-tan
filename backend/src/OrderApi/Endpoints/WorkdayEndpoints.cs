using System.Globalization;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using OrderApi.Dtos;
using OrderApi.Security;
using Shared.Constants;
using Shared.Data;
using Shared.Entities;

namespace OrderApi.Endpoints;

public record CloseWorkdayRequest(string? Note = null);

public static class WorkdayEndpoints
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static void MapWorkdayEndpoints(this IEndpointRouteBuilder app)
    {
        // GET /workdays — Lấy danh sách lịch sử các ngày đã chốt từ PostgreSQL
        app.MapGet("/workdays", async (AppDbContext db, CancellationToken ct) =>
        {
            var archives = await db.WorkdayArchives
                .AsNoTracking()
                .OrderByDescending(w => w.ClosedAt)
                .ToListAsync(ct);

            var payload = archives.Select(MapArchiveResponse).ToList();
            return Results.Ok(payload);
        })
        .WithName("GetWorkdayArchives");

        // POST /workdays/close — Chốt ngày làm việc, lưu vào PostgreSQL & làm trống bảng bếp
        app.MapPost("/workdays/close", async (
            CloseWorkdayRequest? request,
            AppDbContext db,
            CancellationToken ct) =>
        {
            var activeOrders = await db.Orders
                .Include(o => o.Customer)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.MenuItem)
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync(ct);

            if (activeOrders.Count == 0)
            {
                return Results.BadRequest(new
                {
                    message = "Hiện không có đơn hàng nào để chốt ngày.",
                    status = 400
                });
            }

            var unfinishedCount = activeOrders.Count(o =>
                o.Status == OrderStatuses.Pending || o.Status == OrderStatuses.Preparing);
            if (unfinishedCount > 0)
            {
                return Results.BadRequest(new
                {
                    message = $"Không thể chốt ngày khi vẫn còn {unfinishedCount} đơn đang chờ xử lý hoặc đang chế biến. Vui lòng hoàn thành hoặc hủy hết các đơn này trước.",
                    status = 400
                });
            }

            var readyOrders = activeOrders.Where(o => o.Status == OrderStatuses.Ready).ToList();
            var cancelledCount = activeOrders.Count(o => o.Status == OrderStatuses.Cancelled);

            // Chỉ tính doanh thu thực tế từ các món thuộc đơn Hoàn thành (Ready)
            var revenue = readyOrders.Sum(o =>
                o.OrderItems.Count > 0
                    ? o.OrderItems.Sum(i => i.UnitPrice * i.Quantity)
                    : o.TotalAmount);

            var nowUtc = DateTimeOffset.UtcNow;
            var vnNow = nowUtc.ToOffset(TimeSpan.FromHours(7));
            var dateCode = vnNow.ToString("yyyyMMdd");
            var prefix = $"CA-{dateCode}-";
            var existingCount = await db.WorkdayArchives.CountAsync(w => w.Id.StartsWith(prefix), ct);
            var archiveId = $"{prefix}{(existingCount + 1):D2}";

            var viCulture = new CultureInfo("vi-VN");
            var dateLabel = vnNow.ToString("dddd, dd/MM/yyyy", viCulture);

            var orderDtos = activeOrders.Select(OrderResponse.FromEntity).ToList();
            var archive = new WorkdayArchive
            {
                Id = archiveId,
                DateLabel = dateLabel,
                ClosedAt = nowUtc,
                Note = request?.Note?.Trim() ?? string.Empty,
                TotalOrders = activeOrders.Count,
                ReadyCount = readyOrders.Count,
                CancelledCount = cancelledCount,
                Revenue = revenue,
                OrdersJson = JsonSerializer.Serialize(orderDtos, JsonOptions)
            };

            db.WorkdayArchives.Add(archive);
            db.Orders.RemoveRange(activeOrders);
            await db.SaveChangesAsync(ct);

            return Results.Created($"/workdays/{archive.Id}", MapArchiveResponse(archive));
        })
        .AddEndpointFilter<KitchenAuthFilter>()
        .WithName("CloseWorkday");

        // DELETE /workdays/{id} — Xóa 1 bản ghi lịch sử
        app.MapDelete("/workdays/{id}", async (string id, AppDbContext db, CancellationToken ct) =>
        {
            var archive = await db.WorkdayArchives.FirstOrDefaultAsync(w => w.Id == id, ct);
            if (archive is null)
            {
                return Results.NotFound(new { message = $"Không tìm thấy bản ghi lịch sử {id}.", status = 404 });
            }

            db.WorkdayArchives.Remove(archive);
            await db.SaveChangesAsync(ct);
            return Results.Ok(new { deleted = true, id });
        })
        .AddEndpointFilter<KitchenAuthFilter>()
        .WithName("DeleteWorkdayArchive");
    }

    private static object MapArchiveResponse(WorkdayArchive archive)
    {
        List<OrderResponse> parsedOrders;
        try
        {
            parsedOrders = JsonSerializer.Deserialize<List<OrderResponse>>(archive.OrdersJson, JsonOptions)
                ?? new List<OrderResponse>();
        }
        catch
        {
            parsedOrders = new List<OrderResponse>();
        }

        return new
        {
            id = archive.Id,
            dateLabel = archive.DateLabel,
            closedAt = archive.ClosedAt,
            note = archive.Note,
            summary = new
            {
                totalOrders = archive.TotalOrders,
                readyCount = archive.ReadyCount,
                cancelledCount = archive.CancelledCount,
                unfinishedCount = 0,
                revenue = archive.Revenue
            },
            orders = parsedOrders
        };
    }
}
