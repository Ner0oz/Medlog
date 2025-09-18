namespace Medlog.Application.Auth;
public interface ITokenService
{
    string CreateAccessToken(Guid userId, string email);
}
