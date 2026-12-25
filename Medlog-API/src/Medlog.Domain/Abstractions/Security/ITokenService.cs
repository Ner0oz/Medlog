namespace Medlog.Domain.Abstractions.Security;

public interface ITokenService
{
    /// <param name="expiresAt">When the token ends. Left out, it lasts Jwt:AccessTokenMinutes.</param>
    string CreateAccessToken(Guid userId, string email, DateTimeOffset? expiresAt = null);
}
