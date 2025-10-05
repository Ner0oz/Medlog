using MediatR;
using Medlog.Application.Auth.Commands;
using Medlog.Application.Auth.DTOs;
using Medlog.Application.Profile.DTOs;
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Abstractions.Security;
using Medlog.Domain.Abstractions.Services;
using Medlog.Domain.Entities;

namespace Medlog.Application.Auth.Handlers;

public sealed class SignupHandler : IRequestHandler<Signup, AuthResponseWithProfile>
{
    private readonly IUserRepository _users;
    private readonly IUserProfileRepository _profiles;
    private readonly IPasswordHasher _hasher;
    private readonly ITokenService _tokens;
    private readonly IUnitOfWork _uow;

    public SignupHandler(
        IUserRepository users,
        IUserProfileRepository profiles,
        IPasswordHasher hasher,
        ITokenService tokens,
        IUnitOfWork uow)
    {
        _users   = users;
        _profiles = profiles;
        _hasher  = hasher;
        _tokens  = tokens;
        _uow     = uow;
    }

    public async Task<AuthResponseWithProfile> Handle(Signup request, CancellationToken ct)
    {
        var req = request.Body;

        // basic guards
        if (string.IsNullOrWhiteSpace(req.Email) || !req.Email.Contains('@')) throw new ArgumentException("Invalid email.");
        if (string.IsNullOrWhiteSpace(req.Password) || req.Password.Length < 8) throw new ArgumentException("Password too short.");
        if (string.IsNullOrWhiteSpace(req.FirstName) || string.IsNullOrWhiteSpace(req.LastName)) throw new ArgumentException("Names required.");
        if (string.IsNullOrWhiteSpace(req.Phone)) throw new ArgumentException("Phone required.");
        if (req.Dob > DateOnly.FromDateTime(DateTime.UtcNow)) throw new ArgumentException("Invalid DOB.");

        var email = req.Email.Trim().ToLowerInvariant();
        if (await _users.EmailExistsAsync(email, ct))
            throw new InvalidOperationException("EmailAlreadyExists");

        // build entities
        var passwordHash = _hasher.Hash(req.Password);
        var user = new User(email, passwordHash);

        var dobUtc = new DateTime(req.Dob.Year, req.Dob.Month, req.Dob.Day, 0, 0, 0, DateTimeKind.Utc);
        var profile = new UserProfile(user.Id);
        profile.Update(req.FirstName, req.LastName, dobUtc, NormalizePhone(req.Phone));

        // NEW: pre-generate a Subject.Id in code
        var subjectId = Guid.NewGuid();

        // atomic write: user + profile + subject + self access
        await _uow.ExecuteInTransactionAsync(async innerCt =>
        {
            // 1) persist user + profile
            await _users.AddAsync(user, innerCt);
            await _profiles.AddAsync(profile, innerCt);

            // 2) make this connection act as the new user (so RLS passes WITH CHECK)
            await _uow.ExecuteSqlAsync(
                "select set_config('request.jwt.claim.sub', @p0, true);",
                innerCt,
                user.Id.ToString());

            // 3) create subject (one-per-account) + ensure 'self' access (writer)
            await _uow.ExecuteSqlAsync(@"
                INSERT INTO public.subjects (id, account_user_id, type)
                VALUES (@p1::uuid, @p0::uuid, 'self')
                ON CONFLICT (account_user_id) DO NOTHING;

                INSERT INTO public.subject_access (subject_id, user_id, role, relationship)
                VALUES (@p1::uuid, @p0::uuid, 'editor', 'self')
                ON CONFLICT (subject_id, user_id) DO NOTHING;
            ", innerCt, user.Id.ToString(), subjectId.ToString());
        }, ct);

        // token + response
        var accessToken = _tokens.CreateAccessToken(user.Id, email);
        var profileDto = new UserProfileDto(
            profile.UserId,
            profile.FirstName,
            profile.LastName,
            req.Dob,
            profile.Phone,
            profile.UpdatedAt
        );

        return new AuthResponseWithProfile(accessToken, new AuthUser(user.Id, email), profileDto);
    }

    private static string NormalizePhone(string raw)
    {
        var digits = new string(raw.Where(char.IsDigit).ToArray());
        if (string.IsNullOrEmpty(digits)) return raw;
        if (digits.StartsWith("05"))  return "+966" + digits[1..];   // SA: 05xxxxxx -> +9665xxxxxx
        if (digits.StartsWith("966")) return "+" + digits;
        return raw.StartsWith("+") ? raw : "+" + digits.TrimStart('0');
    }
}

