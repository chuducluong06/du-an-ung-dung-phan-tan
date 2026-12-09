using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using OrderApi.Endpoints;
using OrderApi.Security;
using Shared.Data;
using Shared.Integrations;
using Shared.Messaging;

var builder = WebApplication.CreateBuilder(args);

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException("Chua cau hinh ConnectionStrings:DefaultConnection.");

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

builder.Services.Configure<RabbitMqOptions>(
    builder.Configuration.GetSection(RabbitMqOptions.SectionName));
builder.Services.AddSingleton<IRabbitMqPublisher, RabbitMqPublisher>();
builder.Services.AddSingleton<GoogleSheetsSyncService>();
builder.Services.AddSingleton<KitchenTokenService>();

// Chống spam tạo đơn ảo & dò mã PIN bếp (Rate Limiting theo IP thực qua Nginx)
static string ResolveClientIp(HttpContext context)
{
    var forwarded = context.Request.Headers["X-Forwarded-For"].FirstOrDefault();
    if (!string.IsNullOrWhiteSpace(forwarded))
    {
        var firstIp = forwarded.Split(',')[0].Trim();
        if (!string.IsNullOrEmpty(firstIp)) return firstIp;
    }

    var realIp = context.Request.Headers["X-Real-IP"].FirstOrDefault()?.Trim();
    if (!string.IsNullOrEmpty(realIp)) return realIp;

    return context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
}

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, ct) =>
    {
        var retryAfterSeconds = 60;
        if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
        {
            retryAfterSeconds = Math.Max(1, (int)Math.Ceiling(retryAfter.TotalSeconds));
            context.HttpContext.Response.Headers.RetryAfter = retryAfterSeconds.ToString();
        }

        context.HttpContext.Response.ContentType = "application/json; charset=utf-8";
        await context.HttpContext.Response.WriteAsJsonAsync(new
        {
            message = $"Bạn thao tác quá nhanh. Vui lòng chờ {retryAfterSeconds} giây rồi thử lại.",
            status = 429,
            code = "RATE_LIMITED",
            retryAfterSeconds
        }, ct);
    };

    // Chống spam đặt đơn ảo: tối đa 10 đơn / phút / IP
    options.AddPolicy("order-create", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: $"order:{ResolveClientIp(httpContext)}",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    // Chống dò mã PIN bếp: tối đa 6 lần thử / phút / IP
    options.AddPolicy("kitchen-login", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: $"pin:{ResolveClientIp(httpContext)}",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 6,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    // Bảo vệ chung toàn API: 180 yêu cầu / phút / IP
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: $"global:{ResolveClientIp(httpContext)}",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 180,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? ["http://localhost:3000"];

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

var app = builder.Build();

// Tu dong tao schema va seed 16 mon dac san Tay Bac khi PostgreSQL san sang (retry toi da 10 lan)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DatabaseInit");
    const int maxAttempts = 10;
    for (var attempt = 1; attempt <= maxAttempts; attempt++)
    {
        try
        {
            await MenuSeeder.EnsureSeededAsync(db);
            logger.LogInformation("Ket noi PostgreSQL va khoi tao du lieu thuc don thanh cong (lan {Attempt}).", attempt);
            break;
        }
        catch (Exception ex)
        {
            if (attempt == maxAttempts)
            {
                logger.LogWarning(ex, "Chua the ket noi PostgreSQL sau {MaxAttempts} lan thu. Kiem tra container/service PostgreSQL.", maxAttempts);
            }
            else
            {
                logger.LogInformation("Dang cho PostgreSQL san sang (lan {Attempt}/{MaxAttempts})...", attempt, maxAttempts);
                await Task.Delay(TimeSpan.FromSeconds(2));
            }
        }
    }
}

app.UseCors("FrontendPolicy");
app.UseRateLimiter();

// Endpoint kiểm tra trạng thái hoạt động & kết nối PostgreSQL (Deep Health Check)
app.MapGet("/health", async (AppDbContext db, CancellationToken ct) =>
{
    var dbConnected = false;
    try
    {
        dbConnected = await db.Database.CanConnectAsync(ct);
    }
    catch
    {
        dbConnected = false;
    }

    return Results.Ok(new
    {
        status = dbConnected ? "Healthy" : "Degraded",
        service = "OrderApi",
        framework = ".NET 10 Minimal API",
        database = dbConnected ? "Connected" : "Disconnected",
        timestamp = DateTimeOffset.UtcNow
    });
});

app.MapGet("/", () => Results.Ok(new
{
    service = "Bếp Tây Bắc - Order API",
    version = "1.1.0",
    security = new
    {
        kitchenAuth = "HS256 Bearer Token (tự hết hạn 24:00)",
        rateLimiting = new[] { "POST /orders: 10/phút/IP", "POST /auth/kitchen/login: 6/phút/IP" }
    },
    endpoints = new[]
    {
        "GET /health",
        "POST /auth/kitchen/login",
        "GET /auth/kitchen/verify",
        "GET /menu",
        "POST /orders",
        "GET /orders",
        "GET /orders/{id}",
        "PATCH /orders/{id}/status",
        "GET /workdays",
        "POST /workdays/close",
        "DELETE /workdays/{id}"
    }
}));

// Đăng ký các Minimal API Endpoints
app.MapAuthEndpoints();
app.MapMenuEndpoints();
app.MapOrderEndpoints();
app.MapIntegrationEndpoints();
app.MapWorkdayEndpoints();

app.Run();
