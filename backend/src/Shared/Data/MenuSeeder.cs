using Microsoft.EntityFrameworkCore;
using Shared.Entities;

namespace Shared.Data;

public static class MenuSeeder
{
    public static IReadOnlyList<MenuItem> DefaultMenuItems => new List<MenuItem>
    {
        new()
        {
            Id = 1,
            Name = "Thịt Trâu Gác Bếp Lai Châu",
            Description = "Đặc sản trứ danh vùng cao Lai Châu (200g): thịt bắp trâu bản tẩm mắc khén, hạt dổi, ớt rừng hun khói củi nhãn chấm chẩm chéo.",
            Price = 185000m,
            Category = "Món Nướng & Gác Bếp",
            Image = "/images/trau-gac-bep.jpg",
            IsPopular = true,
            PrepTime = "10-12 phút"
        },
        new()
        {
            Id = 2,
            Name = "Gà Đồi Nướng Mắc Khén Sìn Hồ",
            Description = "Gà đồi cao nguyên Sìn Hồ (phần nửa con) da vàng giòn rụm, thịt chắc ngọt ướp hạt mắc khén và sả rừng nướng than hoa.",
            Price = 165000m,
            Category = "Món Nướng & Gác Bếp",
            Image = "/images/ga-doi-nuong.jpg",
            IsPopular = true,
            PrepTime = "15-20 phút"
        },
        new()
        {
            Id = 3,
            Name = "Cá Suối Nướng Pa Pỉnh Tộp Phong Thổ",
            Description = "Cá suối Nậm Na gập đôi nhồi rau thơm, gừng, sả, mắc khén nướng kẹp tre trên than hồng chuẩn vị người Thái Lai Châu.",
            Price = 150000m,
            Category = "Món Nướng & Gác Bếp",
            Image = "/images/pa-pinh-top.jpg",
            IsPopular = true,
            PrepTime = "15-20 phút"
        },
        new()
        {
            Id = 4,
            Name = "Lợn Cắp Nách Nướng Lá Mắc Mật",
            Description = "Đặc sản lợn cắp nách Tam Đường tẩm riềng mẻ nướng xém cạnh giòn bì, ăn kèm lá mắc mật tươi và muối chẩm chéo.",
            Price = 145000m,
            Category = "Món Nướng & Gác Bếp",
            Image = "/images/lon-ban-nuong.jpg",
            IsPopular = false,
            PrepTime = "12-15 phút"
        },
        new()
        {
            Id = 5,
            Name = "Cơm Lam Ống Tre Mường Tè",
            Description = "Gạo nếp nương vùng cao Mường Tè (3 ống) nướng trong ống nứa non dẻo thơm mùi trúc, chấm muối vừng lạc rang giòn.",
            Price = 40000m,
            Category = "Cơm Lam & Xôi",
            Image = "/images/com-lam.jpg",
            IsPopular = true,
            PrepTime = "8-10 phút"
        },
        new()
        {
            Id = 6,
            Name = "Xôi Tím & Ngũ Sắc Lai Châu",
            Description = "Nếp nương đồ cùng lá khẩu cắm đặc trưng Lai Châu tạo sắc tím và ngũ sắc tự nhiên, dẻo mềm thơm ngậy hương núi rừng.",
            Price = 50000m,
            Category = "Cơm Lam & Xôi",
            Image = "/images/xoi-ngu-sac.jpg",
            IsPopular = true,
            PrepTime = "8-10 phút"
        },
        new()
        {
            Id = 7,
            Name = "Thắng Cố Cao Nguyên Sìn Hồ",
            Description = "Nồi thắng cố phiên chợ Sìn Hồ hầm thảo quả, quế hồi, hạt dổi và sả rừng đậm đà, ăn nóng cùng rau cải mèo giòn ngọt.",
            Price = 220000m,
            Category = "Lẩu & Canh Rừng",
            Image = "/images/thang-co.jpg",
            IsPopular = false,
            PrepTime = "15-18 phút"
        },
        new()
        {
            Id = 8,
            Name = "Canh Cải Mèo Sìn Hồ Nấu Gừng",
            Description = "Rau cải mèo trồng trên cao nguyên Sìn Hồ tươi giòn đặc trưng, nấu cùng gừng ta đập dập và thịt băm ngọt thanh, ấm bụng.",
            Price = 55000m,
            Category = "Lẩu & Canh Rừng",
            Image = "/images/canh-cai-meo.jpg",
            IsPopular = false,
            PrepTime = "8-12 phút"
        },
        new()
        {
            Id = 9,
            Name = "Nộm Hoa Ban & Rau Dớn Lai Châu",
            Description = "Cánh hoa ban và rau dớn rừng Lai Châu thanh mát trộn tôm suối rang giòn, lạc rang và nước sốt chẩm chéo chua cay.",
            Price = 65000m,
            Category = "Món Nhắm & Chẩm Chéo",
            Image = "/images/nom-hoa-ban.jpg",
            IsPopular = false,
            PrepTime = "8-10 phút"
        },
        new()
        {
            Id = 10,
            Name = "Trà Shan Tuyết Cổ Thụ Tả Lèng",
            Description = "Trà Shan Tuyết cổ thụ Tả Lèng – Tam Đường (Lai Châu) ủ lạnh kết hợp mật ong hoa rừng ngọt thanh, giải nhiệt tức thì.",
            Price = 30000m,
            Category = "Đồ Uống Núi Rừng",
            Image = "/images/tra-shan-tuyet.jpg",
            IsPopular = true,
            PrepTime = "3-5 phút"
        },
        new()
        {
            Id = 11,
            Name = "Nước Mơ Rừng Sìn Hồ Đá",
            Description = "Mơ rừng cao nguyên Sìn Hồ ngâm đường phèn thủ công, vị chua ngọt dịu mát cực hợp dùng cùng các món nướng Tây Bắc.",
            Price = 25000m,
            Category = "Đồ Uống Núi Rừng",
            Image = "/images/nuoc-mo-rung.jpg",
            IsPopular = false,
            PrepTime = "3-5 phút"
        },
        new()
        {
            Id = 12,
            Name = "Thịt Lợn Gác Bếp Mường Tè",
            Description = "Thịt lợn bản Thu Lũm – Mường Tè (200g) tẩm ướp mắc khén, hạt dổi, gừng tỏi gác bếp củi rừng mềm ngọt, thơm nức mũi.",
            Price = 155000m,
            Category = "Món Nướng & Gác Bếp",
            Image = "/images/lon-gac-bep.jpg",
            IsPopular = true,
            PrepTime = "10-12 phút"
        },
        new()
        {
            Id = 13,
            Name = "Gà Đen Bó Xôi Chiên Phồng",
            Description = "Gà đen H’Mông đặc sản Lai Châu nguyên con tẩm gia vị rừng bọc trong lớp xôi nếp nương chiên phồng vàng giòn rụm.",
            Price = 320000m,
            Category = "Món Nướng & Gác Bếp",
            Image = "/images/ga-bo-xoi.jpg",
            IsPopular = true,
            PrepTime = "20-25 phút"
        },
        new()
        {
            Id = 14,
            Name = "Cá Hồi Tam Đường Nướng Giấy Bạc",
            Description = "Cá hồi nước lạnh vùng cao Tam Đường nướng giấy bạc cùng thì là, sả ớt thơm béo đậm vị, chấm muối tiêu chanh ớt xanh.",
            Price = 195000m,
            Category = "Món Nướng & Gác Bếp",
            Image = "/images/ca-hoi-nuong.jpg",
            IsPopular = false,
            PrepTime = "15-18 phút"
        },
        new()
        {
            Id = 15,
            Name = "Lẩu Gà Đen Hầm Sâm Đương Quy Sìn Hồ",
            Description = "Nồi lẩu gà đen H’Mông hầm sâm đương quy Sìn Hồ, táo đỏ, kỷ tử cùng nấm tươi và rau cải mèo ngọt thanh bổ dưỡng.",
            Price = 350000m,
            Category = "Lẩu & Canh Rừng",
            Image = "/images/lau-ga-den.jpg",
            IsPopular = true,
            PrepTime = "20-25 phút"
        },
        new()
        {
            Id = 16,
            Name = "Rượu Pu Si Lung Mường Tè (Bình 300ml)",
            Description = "Đặc sản rượu men lá vùng cao Mường Tè – Lai Châu ủ từ nguồn nước suối đỉnh Pu Si Lung, êm dịu, thơm nồng và không gây đau đầu.",
            Price = 75000m,
            Category = "Đồ Uống Núi Rừng",
            Image = "/images/ruou-tao-meo.jpg",
            IsPopular = false,
            PrepTime = "2-3 phút"
        }
    };

    public static async Task EnsureSeededAsync(AppDbContext db, CancellationToken ct = default)
    {
        await db.Database.EnsureCreatedAsync(ct);

        await db.Database.ExecuteSqlRawAsync("""
            CREATE TABLE IF NOT EXISTS app_settings (
                key VARCHAR(100) PRIMARY KEY,
                value TEXT NOT NULL DEFAULT '',
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            CREATE TABLE IF NOT EXISTS workday_archives (
                id VARCHAR(40) PRIMARY KEY,
                date_label VARCHAR(120) NOT NULL DEFAULT '',
                closed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                note TEXT NOT NULL DEFAULT '',
                total_orders INT NOT NULL DEFAULT 0,
                ready_count INT NOT NULL DEFAULT 0,
                cancelled_count INT NOT NULL DEFAULT 0,
                revenue NUMERIC(12,2) NOT NULL DEFAULT 0,
                orders_json TEXT NOT NULL DEFAULT '[]'
            );
            """, ct);

        if (await db.MenuItems.AnyAsync(ct))
        {
            return;
        }

        await db.MenuItems.AddRangeAsync(DefaultMenuItems, ct);
        await db.SaveChangesAsync(ct);
    }
}
