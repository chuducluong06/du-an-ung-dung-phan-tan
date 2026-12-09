using OrderApi.Security;

namespace OrderApi.Endpoints;

public record KitchenPinLoginRequest(string? Pin);

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        // POST /auth/kitchen/login — Xác thực PIN nhân viên bếp & cấp Bearer JWT hết hạn lúc 24:00
        app.MapPost("/auth/kitchen/login", (
            KitchenPinLoginRequest request,
            KitchenTokenService tokenService,
            ILoggerFactory loggerFactory) =>
        {
            var logger = loggerFactory.CreateLogger("AuthEndpoints");

            if (!tokenService.VerifyPin(request?.Pin))
            {
                logger.LogWarning("Nhap sai ma PIN khu vuc bep.");
                return Results.Json(
                    new
                    {
                        message = "Mã PIN chưa đúng. Vui lòng thử lại.",
                        status = 401,
                        code = "INVALID_PIN"
                    },
                    statusCode: StatusCodes.Status401Unauthorized
                );
            }

            var issued = tokenService.IssueDailyToken();
            logger.LogInformation("Dang nhap phien bep thanh cong cho ngay {Day}.", issued.Day);

            return Results.Ok(new
            {
                token = issued.Token,
                expiresAt = issued.ExpiresAt,
                day = issued.Day,
                role = issued.Role
            });
        })
        .RequireRateLimiting("kitchen-login")
        .WithName("KitchenPinLogin");

        // GET /auth/kitchen/verify — Kiểm tra phiên Bearer token hiện tại còn hợp lệ không
        app.MapGet("/auth/kitchen/verify", (HttpContext httpContext, KitchenTokenService tokenService) =>
        {
            var result = tokenService.ValidateRequest(httpContext);
            return Results.Ok(new
            {
                authenticated = true,
                role = "kitchen",
                day = result.Day,
                expiresAt = result.ExpiresAt
            });
        })
        .AddEndpointFilter<KitchenAuthFilter>()
        .WithName("VerifyKitchenToken");
    }
}
