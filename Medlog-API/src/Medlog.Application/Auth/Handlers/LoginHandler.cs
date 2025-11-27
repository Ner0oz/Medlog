using MediatR;
using Microsoft.Extensions.Logging;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Security;

public sealed class LoginHandler : IRequestHandler<Login, AuthResponse>
{
    private readonly IUserRepository _users;
    private readonly IPasswordHasher _hasher;
    private readonly ITokenService _tokens;
    private readonly ILogger<LoginHandler> _log;

    public LoginHandler(IUserRepository users, IPasswordHasher hasher,
                        ITokenService tokens, ILogger<LoginHandler> log)
    {
        _users = users; _hasher = hasher; _tokens = tokens; _log = log;
    }

    public async Task<AuthResponse> Handle(Login req, CancellationToken ct)
    {
        var email = req.Body.Email?.Trim().ToLowerInvariant();
        if (string.IsNullOrEmpty(email) || string.IsNullOrEmpty(req.Body.Password))
        {
            _log.LogInformation("Login failed: missing email/password");
            throw new UnauthorizedAccessException("missing_input");   // distinct reason
        }

        var user = await _users.FindByEmailAsync(email!, ct);
        if (user is null)
        {
            _log.LogInformation("Login failed: user not found for {Email}", email);
            throw new UnauthorizedAccessException("user_not_found");  // distinct reason
        }

        if (string.IsNullOrWhiteSpace(user.PasswordHash))
        {
            _log.LogWarning("Login failed: empty password hash for user {UserId}", user.Id);
            throw new UnauthorizedAccessException("empty_hash");      // distinct reason
        }

        bool ok;
        try { ok = _hasher.Verify(req.Body.Password, user.PasswordHash); }
        catch (Exception ex)
        {
            _log.LogError(ex, "Password verify threw for user {UserId}", user.Id);
            throw; // real bug -> 500 surfaces
        }

        if (!ok)
        {
            _log.LogInformation("Login failed: bad password for user {UserId}", user.Id);
            throw new UnauthorizedAccessException("bad_password");    // distinct reason
        }

        var jwt = _tokens.CreateAccessToken(user.Id, user.Email);
        return new AuthResponse(jwt, new AuthUser(user.Id, user.Email));
    }
}
