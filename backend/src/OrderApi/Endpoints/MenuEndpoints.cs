using Microsoft.EntityFrameworkCore;
using OrderApi.Dtos;
using Shared.Data;

namespace OrderApi.Endpoints;

public static class MenuEndpoints
{
    public static void MapMenuEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/menu", async (AppDbContext db, CancellationToken ct) =>
        {
            var items = await db.MenuItems
                .AsNoTracking()
                .OrderBy(m => m.Id)
                .Select(m => new MenuItemDto(
                    m.Id,
                    m.Name,
                    m.Description,
                    m.Price,
                    m.Category,
                    m.Image,
                    m.IsPopular,
                    m.PrepTime
                ))
                .ToListAsync(ct);

            return Results.Ok(items);
        })
        .WithName("GetMenu");
    }
}
