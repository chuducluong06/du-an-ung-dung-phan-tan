using KitchenWorker.Workers;
using Microsoft.EntityFrameworkCore;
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
builder.Services.AddHostedService<KitchenBackgroundWorker>();

var app = builder.Build();

app.MapGet("/health", () => Results.Ok(new
{
    status = "Healthy",
    service = "KitchenWorker",
    timestamp = DateTimeOffset.UtcNow
}));

app.Run();
