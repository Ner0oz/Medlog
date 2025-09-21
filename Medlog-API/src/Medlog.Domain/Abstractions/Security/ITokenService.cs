namespace Medlog.Domain.Abstractions.Security;

public interface ITokenService
{
    string CreateAccessToken(Guid userId, string email);
}
