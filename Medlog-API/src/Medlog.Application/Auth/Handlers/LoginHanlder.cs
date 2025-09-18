using MediatR;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Security;

namespace Medlog.Application.Auth;

public sealed class LoginHandler(
    IUserRepository users, IPasswordHasher hasher, ITokenService tokens
) : IRequestHandler<Login, AuthResponse>
{
    public async Task<AuthResponse> Handle(Login req, CancellationToken ct)
    {
        var email = req.Body.Email.Trim().ToLowerInvariant();
        var user = await users.FindByEmailAsync(email, ct)
                   ?? throw new UnauthorizedAccessException("Invalid credentials.");

        if (!hasher.Verify(req.Body.Password, user.PasswordHash))
            throw new UnauthorizedAccessException("Invalid credentials.");

        var jwt = tokens.CreateAccessToken(user.Id, user.Email);
        return new AuthResponse(jwt, new AuthUser(user.Id, user.Email));
    }
}
