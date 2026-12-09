using System.Collections.Concurrent;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using OrderApi.Dtos;
using OrderApi.Security;
using Shared.Constants;
using Shared.Data;
using Shared.Entities;
using Shared.Events;
using Shared.Integrations;
using Shared.Messaging;

namespace OrderApi.Endpoints;

public static class OrderEndpoints
{
    private static readonly Regex PhoneRegex = new(@"^(0\d{9}|\+84\d{9})$", RegexOptions.Compiled);
    private static readonly TimeSpan IdempotencyTtl = TimeSpan.FromMinutes(5);
    private static readonly ConcurrentDictionary<string, (OrderResponse Response, DateTimeOffset ExpiresAt)> IdempotencyCache = new();

    public static void MapOrderEndpoints(this IEndpointRouteBuilder app)
    {
        // GET /orders?status=Pending
        app.MapGet("/orders", async (string? status, AppDbContext db, CancellationToken ct) =>
        {
            var query = db.Orders
                .AsNoTracking()
                .Include(o => o.Customer)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.MenuItem)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(status))
            {
                if (!OrderStatuses.IsValid(status))
                {
                    return Results.BadRequest(new
                    {
                        message = $"Trạng thái '{status}' không hợp lệ. Chỉ chấp nhận: Pending, Preparing, Ready, Cancelled.",
                        status = 400
                    });
                }
                query = query.Where(o => o.Status == status);
            }

            var orders = await query
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync(ct);

            return Results.Ok(orders.Select(OrderResponse.FromEntity));
        })
        .WithName("GetOrders");

        // GET /orders/{id} (hỗ trợ cả mã ORD-0001 lẫn ID số)
        app.MapGet("/orders/{id}", async (string id, AppDbContext db, CancellationToken ct) =>
        {
            var normalized = id.Trim().ToUpperInvariant();
            var isNumeric = int.TryParse(normalized, out var numericId);

            var order = await db.Orders
                .AsNoTracking()
                .Include(o => o.Customer)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.MenuItem)
                .FirstOrDefaultAsync(
                    o => o.OrderCode.ToUpper() == normalized || (isNumeric && o.Id == numericId),
                    ct
                );

            if (order is null)
            {
                return Results.NotFound(new
                {
                    message = $"Không tìm thấy đơn hàng {id}.",
                    status = 404
                });
            }

            return Results.Ok(OrderResponse.FromEntity(order));
        })
        .WithName("GetOrderById");

        // POST /orders — Backend tự tính tổng tiền từ giá món trong PostgreSQL & phát OrderCreated lên RabbitMQ
        app.MapPost("/orders", async (
            HttpContext httpContext,
            CreateOrderRequest request,
            AppDbContext db,
            IRabbitMqPublisher publisher,
            GoogleSheetsSyncService sheetsSync,
            IConfiguration config,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            var logger = loggerFactory.CreateLogger("OrderEndpoints");

            // Chống gửi trùng đơn (Idempotency-Key) khi mạng chập chờn hoặc bấm đúp
            var idemKey = httpContext.Request.Headers["X-Idempotency-Key"].FirstOrDefault()?.Trim() ?? string.Empty;
            if (!string.IsNullOrEmpty(idemKey))
            {
                var nowCheck = DateTimeOffset.UtcNow;
                foreach (var (k, entry) in IdempotencyCache.ToArray())
                {
                    if (entry.ExpiresAt <= nowCheck) IdempotencyCache.TryRemove(k, out _);
                }

                if (IdempotencyCache.TryGetValue(idemKey, out var cached) && cached.ExpiresAt > nowCheck)
                {
                    logger.LogInformation("Phat hien X-Idempotency-Key trung ({Key}) -> Tra lai don {OrderCode}.", idemKey, cached.Response.Id);
                    return Results.Created($"/orders/{cached.Response.Id}", cached.Response);
                }
            }

            // Kiểm tra giờ phục vụ nếu được bật trong cấu hình
            var enforceHours = config.GetValue<bool>("Kitchen:EnforceWorkingHours", false);
            if (enforceHours && !KitchenSchedule.IsWithinWorkingHours())
            {
                return Results.BadRequest(new
                {
                    message = $"Đã ngoài giờ nhận đơn ({KitchenSchedule.OpenHour:D2}:00 – {KitchenSchedule.CloseHour:D2}:00). Bếp tạm ngưng nhận đơn mới.",
                    status = 400
                });
            }

            // Validate thông tin khách hàng
            var customerName = request.Customer?.Name?.Trim() ?? string.Empty;
            var customerPhone = Regex.Replace(request.Customer?.Phone?.Trim() ?? string.Empty, @"[\s.-]", "");

            if (customerName.Length < 2)
            {
                return Results.BadRequest(new { message = "Vui lòng nhập họ tên khách hàng (tối thiểu 2 ký tự).", status = 400 });
            }

            if (!PhoneRegex.IsMatch(customerPhone))
            {
                return Results.BadRequest(new { message = "Số điện thoại không hợp lệ (VD: 0901234567).", status = 400 });
            }

            if (request.Items is null || request.Items.Count == 0)
            {
                return Results.BadRequest(new { message = "Đơn hàng phải có ít nhất 1 món ăn.", status = 400 });
            }

            if (request.Items.Any(i => i.Quantity <= 0))
            {
                return Results.BadRequest(new { message = "Số lượng mỗi món phải lớn hơn 0.", status = 400 });
            }

            // Gộp các dòng trùng menu_item_id nếu có
            var groupedItems = request.Items
                .GroupBy(i => i.MenuItemId)
                .Select(g => new { MenuItemId = g.Key, Quantity = g.Sum(x => x.Quantity) })
                .ToList();

            var requestedIds = groupedItems.Select(g => g.MenuItemId).ToList();
            var menuMap = await db.MenuItems
                .Where(m => requestedIds.Contains(m.Id))
                .ToDictionaryAsync(m => m.Id, ct);

            var missingIds = requestedIds.Where(mid => !menuMap.ContainsKey(mid)).ToList();
            if (missingIds.Count > 0)
            {
                return Results.BadRequest(new
                {
                    message = $"Không tìm thấy món ăn có mã: {string.Join(", ", missingIds)}.",
                    status = 400
                });
            }

            // Tìm hoặc tạo khách hàng theo SĐT
            var customer = await db.Customers.FirstOrDefaultAsync(c => c.Phone == customerPhone, ct);
            if (customer is null)
            {
                customer = new Customer { Name = customerName, Phone = customerPhone };
                db.Customers.Add(customer);
                await db.SaveChangesAsync(ct);
            }
            else if (!string.Equals(customer.Name, customerName, StringComparison.Ordinal))
            {
                customer.Name = customerName;
            }

            // Sinh mã đơn tăng dần ORD-0001
            var lastId = await db.Orders.MaxAsync(o => (int?)o.Id, ct) ?? 0;
            var orderCode = $"ORD-{(lastId + 1):D4}";

            // Backend tự tính tổng tiền từ giá món trong Database
            decimal totalAmount = 0m;
            var orderItems = new List<OrderItem>();
            foreach (var item in groupedItems)
            {
                var menuItem = menuMap[item.MenuItemId];
                totalAmount += menuItem.Price * item.Quantity;
                orderItems.Add(new OrderItem
                {
                    MenuItemId = menuItem.Id,
                    MenuItem = menuItem,
                    Quantity = item.Quantity,
                    UnitPrice = menuItem.Price
                });
            }

            var now = DateTimeOffset.UtcNow;
            var order = new Order
            {
                OrderCode = orderCode,
                CustomerId = customer.Id,
                Customer = customer,
                TotalAmount = totalAmount,
                Status = OrderStatuses.Pending,
                Note = request.Note?.Trim() ?? string.Empty,
                DiningType = string.IsNullOrWhiteSpace(request.DiningType) ? "dine_in" : request.DiningType.Trim(),
                TableNumber = request.TableNumber?.Trim() ?? string.Empty,
                PaymentMethod = string.IsNullOrWhiteSpace(request.PaymentMethod) ? "cash" : request.PaymentMethod.Trim(),
                CreatedAt = now,
                UpdatedAt = now,
                OrderItems = orderItems
            };

            db.Orders.Add(order);
            await db.SaveChangesAsync(ct);

            logger.LogInformation(
                "Tao don hang thanh cong: {OrderCode} | Khach: {Customer} | Tong: {Total} VND",
                order.OrderCode,
                customer.Name,
                order.TotalAmount
            );

            // Phát message OrderCreated bền vững lên RabbitMQ để KitchenWorker tiếp nhận
            try
            {
                await publisher.PublishOrderCreatedAsync(new OrderCreatedEvent
                {
                    OrderId = order.OrderCode,
                    CreatedAt = order.CreatedAt
                }, ct);
            }
            catch (Exception ex)
            {
                logger.LogWarning(
                    ex,
                    "Don {OrderCode} da luu vao PostgreSQL nhung chua the gui len RabbitMQ luc nay.",
                    order.OrderCode
                );
            }

            var response = OrderResponse.FromEntity(order);
            if (!string.IsNullOrEmpty(idemKey))
            {
                IdempotencyCache[idemKey] = (response, DateTimeOffset.UtcNow.Add(IdempotencyTtl));
            }
            _ = sheetsSync.TriggerOrderSyncInBackgroundAsync(order.OrderCode, "order");
            return Results.Created($"/orders/{order.OrderCode}", response);
        })
        .RequireRateLimiting("order-create")
        .WithName("CreateOrder");

        // PATCH /orders/{id}/status — Kiểm tra luồng trạng thái, cập nhật PostgreSQL & phát OrderStatusChanged lên RabbitMQ
        app.MapPatch("/orders/{id}/status", async (
            string id,
            UpdateOrderStatusRequest request,
            AppDbContext db,
            IRabbitMqPublisher publisher,
            GoogleSheetsSyncService sheetsSync,
            ILoggerFactory loggerFactory,
            CancellationToken ct) =>
        {
            var logger = loggerFactory.CreateLogger("OrderEndpoints");
            var nextStatus = request.Status?.Trim() ?? string.Empty;

            if (!OrderStatuses.IsValid(nextStatus))
            {
                return Results.BadRequest(new
                {
                    message = $"Trạng thái '{nextStatus}' không hợp lệ. Chỉ chấp nhận: Pending, Preparing, Ready, Cancelled.",
                    status = 400
                });
            }

            var normalized = id.Trim().ToUpperInvariant();
            var isNumeric = int.TryParse(normalized, out var numericId);

            var order = await db.Orders
                .Include(o => o.Customer)
                .Include(o => o.OrderItems)
                    .ThenInclude(oi => oi.MenuItem)
                .FirstOrDefaultAsync(
                    o => o.OrderCode.ToUpper() == normalized || (isNumeric && o.Id == numericId),
                    ct
                );

            if (order is null)
            {
                return Results.NotFound(new
                {
                    message = $"Không tìm thấy đơn hàng {id}.",
                    status = 404
                });
            }

            if (!OrderStatuses.CanTransition(order.Status, nextStatus))
            {
                return Results.Conflict(new
                {
                    message = $"Không thể chuyển trạng thái đơn {order.OrderCode} từ '{order.Status}' sang '{nextStatus}'.",
                    status = 409
                });
            }

            var previousStatus = order.Status;
            order.Status = nextStatus;
            order.UpdatedAt = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);

            logger.LogInformation(
                "Cap nhat trang thai don {OrderCode}: {OldStatus} -> {NewStatus}",
                order.OrderCode,
                previousStatus,
                nextStatus
            );

            // Phát sự kiện OrderStatusChanged lên RabbitMQ cho NotificationService
            try
            {
                await publisher.PublishOrderStatusChangedAsync(new OrderStatusChangedEvent
                {
                    OrderId = order.OrderCode,
                    Status = order.Status,
                    OccurredAt = order.UpdatedAt
                }, ct);
            }
            catch (Exception ex)
            {
                logger.LogWarning(
                    ex,
                    "Da cap nhat don {OrderCode} trong PostgreSQL nhung chua the phat su kien OrderStatusChanged len RabbitMQ.",
                    order.OrderCode
                );
            }

            _ = sheetsSync.TriggerOrderSyncInBackgroundAsync(order.OrderCode, "status");
            return Results.Ok(OrderResponse.FromEntity(order));
        })
        .AddEndpointFilter<KitchenAuthFilter>()
        .WithName("UpdateOrderStatus");
    }
}
