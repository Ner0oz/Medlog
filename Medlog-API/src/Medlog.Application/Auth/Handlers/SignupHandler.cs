using MediatR;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Security;
using Medlog.Domain.Entities;

namespace Medlog.Application.Auth;

public sealed class SignupHandler(
    IUserRepository users, IPasswordHasher hasher, ITokenService tokens
) : IRequestHandler<Signup, AuthResponse>
{
    public async Task<AuthResponse> Handle(Signup req, CancellationToken ct)
    {
        var email = req.Body.Email.Trim().ToLowerInvariant();
        if (await users.EmailExistsAsync(email, ct))
            throw new InvalidOperationException("Email already in use.");

        var user = new User(email, hasher.Hash(req.Body.Password));
        await users.AddAsync(user, ct);

        var jwt = tokens.CreateAccessToken(user.Id, user.Email);
        return new AuthResponse(jwt, new AuthUser(user.Id, user.Email));
    }
}
