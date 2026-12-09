using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace OrderApi.Security;

public sealed record KitchenTokenIssueResult(
    string Token,
    DateTimeOffset ExpiresAt,
    string Day,
    string Role
);

public sealed record KitchenTokenValidationResult(
    bool IsValid,
    string? Day = null,
    DateTimeOffset? ExpiresAt = null,
    string? Error = null
);

public sealed class KitchenTokenService
{
    private static readonly TimeSpan VietnamOffset = TimeSpan.FromHours(7);
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly string _expectedPin;
    private readonly byte[] _signingKey;

    public KitchenTokenService(IConfiguration configuration)
    {
        var configuredPin = configuration["Kitchen:Pin"]?.Trim();
        _expectedPin = string.IsNullOrEmpty(configuredPin) ? "1706" : configuredPin;

        var configuredSecret = configuration["Kitchen:AuthSecret"]?.Trim();
        var secretSource = string.IsNullOrEmpty(configuredSecret)
            ? $"bep-tay-bac-thu-lum-lai-chau-kitchen-secret-{_expectedPin}"
            : configuredSecret;

        _signingKey = SHA256.HashData(Encoding.UTF8.GetBytes(secretSource));
    }

    public bool VerifyPin(string? candidatePin)
    {
        if (string.IsNullOrWhiteSpace(candidatePin))
        {
            return false;
        }

        var expectedBytes = Encoding.UTF8.GetBytes(_expectedPin);
        var candidateBytes = Encoding.UTF8.GetBytes(candidatePin.Trim());
        if (expectedBytes.Length != candidateBytes.Length)
        {
            return false;
        }

        return CryptographicOperations.FixedTimeEquals(expectedBytes, candidateBytes);
    }

    public KitchenTokenIssueResult IssueDailyToken()
    {
        var nowUtc = DateTimeOffset.UtcNow;
        var vnNow = nowUtc.ToOffset(VietnamOffset);
        var todayKey = vnNow.ToString("yyyy-MM-dd");

        // Tự động hết hạn đúng 24:00 (00:00 ngày hôm sau theo giờ Việt Nam UTC+7)
        var nextMidnightVn = new DateTimeOffset(
            vnNow.Year,
            vnNow.Month,
            vnNow.Day,
            0,
            0,
            0,
            VietnamOffset
        ).AddDays(1);

        var headerJson = JsonSerializer.Serialize(new { alg = "HS256", typ = "JWT" }, JsonOptions);
        var payloadJson = JsonSerializer.Serialize(new
        {
            sub = "kitchen-staff",
            role = "kitchen",
            day = todayKey,
            iat = nowUtc.ToUnixTimeSeconds(),
            exp = nextMidnightVn.ToUnixTimeSeconds()
        }, JsonOptions);

        var headerPart = Base64UrlEncode(Encoding.UTF8.GetBytes(headerJson));
        var payloadPart = Base64UrlEncode(Encoding.UTF8.GetBytes(payloadJson));
        var unsignedToken = $"{headerPart}.{payloadPart}";
        var signaturePart = Base64UrlEncode(ComputeSignature(unsignedToken));

        return new KitchenTokenIssueResult(
            Token: $"{unsignedToken}.{signaturePart}",
            ExpiresAt: nextMidnightVn,
            Day: todayKey,
            Role: "kitchen"
        );
    }

    public KitchenTokenValidationResult ValidateToken(string? token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return new KitchenTokenValidationResult(false, Error: "Thiếu mã xác thực phiên bếp.");
        }

        var parts = token.Trim().Split('.');
        if (parts.Length != 3)
        {
            return new KitchenTokenValidationResult(false, Error: "Định dạng mã xác thực không hợp lệ.");
        }

        var unsignedToken = $"{parts[0]}.{parts[1]}";
        byte[] providedSig;
        try
        {
            providedSig = Base64UrlDecode(parts[2]);
        }
        catch
        {
            return new KitchenTokenValidationResult(false, Error: "Chữ ký mã xác thực không hợp lệ.");
        }

        var expectedSig = ComputeSignature(unsignedToken);
        if (providedSig.Length != expectedSig.Length ||
            !CryptographicOperations.FixedTimeEquals(providedSig, expectedSig))
        {
            return new KitchenTokenValidationResult(false, Error: "Chữ ký mã xác thực không khớp.");
        }

        try
        {
            var payloadBytes = Base64UrlDecode(parts[1]);
            using var doc = JsonDocument.Parse(payloadBytes);
            var root = doc.RootElement;

            var role = root.TryGetProperty("role", out var roleProp) ? roleProp.GetString() : null;
            var day = root.TryGetProperty("day", out var dayProp) ? dayProp.GetString() : null;
            var expUnix = root.TryGetProperty("exp", out var expProp) ? expProp.GetInt64() : 0;

            if (!string.Equals(role, "kitchen", StringComparison.Ordinal))
            {
                return new KitchenTokenValidationResult(false, Error: "Quyền truy cập không hợp lệ.");
            }

            var nowUtc = DateTimeOffset.UtcNow;
            var expiresAt = DateTimeOffset.FromUnixTimeSeconds(expUnix);
            if (expiresAt <= nowUtc)
            {
                return new KitchenTokenValidationResult(false, Error: "Phiên bếp đã hết hạn (qua 24:00).");
            }

            var todayKey = nowUtc.ToOffset(VietnamOffset).ToString("yyyy-MM-dd");
            if (!string.Equals(day, todayKey, StringComparison.Ordinal))
            {
                return new KitchenTokenValidationResult(false, Error: "Phiên bếp thuộc ngày cũ, vui lòng nhập PIN lại.");
            }

            return new KitchenTokenValidationResult(true, Day: day, ExpiresAt: expiresAt);
        }
        catch
        {
            return new KitchenTokenValidationResult(false, Error: "Không thể giải mã phiên bếp.");
        }
    }

    public KitchenTokenValidationResult ValidateRequest(HttpContext httpContext)
    {
        var authHeader = httpContext.Request.Headers.Authorization.FirstOrDefault();
        if (string.IsNullOrWhiteSpace(authHeader) ||
            !authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            return new KitchenTokenValidationResult(false, Error: "Yêu cầu xác thực nhân viên bếp.");
        }

        var token = authHeader["Bearer ".Length..].Trim();
        return ValidateToken(token);
    }

    private byte[] ComputeSignature(string unsignedToken)
    {
        using var hmac = new HMACSHA256(_signingKey);
        return hmac.ComputeHash(Encoding.UTF8.GetBytes(unsignedToken));
    }

    private static string Base64UrlEncode(byte[] bytes)
    {
        return Convert.ToBase64String(bytes)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2: padded += "=="; break;
            case 3: padded += "="; break;
        }
        return Convert.FromBase64String(padded);
    }
}
