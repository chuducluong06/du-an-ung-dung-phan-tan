namespace OrderApi.Security;

public sealed class KitchenAuthFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(
        EndpointFilterInvocationContext context,
        EndpointFilterDelegate next)
    {
        var tokenService = context.HttpContext.RequestServices.GetRequiredService<KitchenTokenService>();
        var result = tokenService.ValidateRequest(context.HttpContext);

        if (!result.IsValid)
        {
            return Results.Json(
                new
                {
                    message = result.Error ?? "Phiên bếp chưa xác thực hoặc đã hết hạn. Vui lòng nhập mã PIN để tiếp tục.",
                    status = 401,
                    code = "KITCHEN_UNAUTHORIZED"
                },
                statusCode: StatusCodes.Status401Unauthorized
            );
        }

        return await next(context);
    }
}
