using Microsoft.EntityFrameworkCore;
using OrderApi.Endpoints;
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

// Endpoint kiểm tra trạng thái hoạt động (Health Check)
app.MapGet("/health", () => Results.Ok(new
{
    status = "Healthy",
    service = "OrderApi",
    framework = ".NET 10 Minimal API",
    timestamp = DateTimeOffset.UtcNow
}));

app.MapGet("/", () => Results.Ok(new
{
    service = "Bếp Tây Bắc - Order API",
    version = "1.0.0",
    endpoints = new[]
    {
        "GET /health",
        "GET /menu",
        "POST /orders",
        "GET /orders",
        "GET /orders/{id}",
        "PATCH /orders/{id}/status"
    }
}));

// Đăng ký các Minimal API Endpoints (Ngày 17)
app.MapMenuEndpoints();
app.MapOrderEndpoints();
app.MapIntegrationEndpoints();

app.Run();
