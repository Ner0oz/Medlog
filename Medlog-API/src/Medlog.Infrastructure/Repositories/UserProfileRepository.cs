// Medlog.Infrastructure/Repositories/UserProfileRepository.cs
using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

public sealed class UserProfileRepository : IUserProfileRepository
{
    private readonly MedlogDbContext _db;
    public UserProfileRepository(MedlogDbContext db) => _db = db;

    public Task<UserProfile> GetAsync(Guid userId, CancellationToken ct) =>
        _db.UserProfiles.AsNoTracking().SingleAsync(p => p.UserId == userId, ct);

    public async Task AddAsync(UserProfile profile, CancellationToken ct)
    {
        await _db.UserProfiles.AddAsync(profile, ct);
        await _db.SaveChangesAsync(ct);
    }

    // NEW
    public async Task<string?> GetAvatarPathByUserIdAsync(Guid userId, CancellationToken ct)
    {
        return await _db.UserProfiles
            .Where(p => p.UserId == userId)
            .Select(p => p.AvatarUrl)
            .FirstOrDefaultAsync(ct);
    }

    // NEW — use the domain method
    public async Task SetAvatarPathByUserIdAsync(Guid userId, string path, CancellationToken ct)
    {
        var profile = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        if (profile is null)
        {
            profile = new UserProfile(userId);
            profile.SetAvatar(path);
            _db.UserProfiles.Add(profile);
        }
        else
        {
            profile.SetAvatar(path);
            // tracked entity; no direct property sets from infra needed
        }

        await _db.SaveChangesAsync(ct);
    }

     public async Task UpsertAvatarUrlAsync(Guid userId, string? avatarUrl, CancellationToken ct)
    {
        var row = await _db.UserProfiles.FirstOrDefaultAsync(p => p.UserId == userId, ct);
        if (row is null)
        {
            row = new UserProfile(userId);
            // set via internal setter or constructor; if immutable in domain, expose a method:
            // row.SetAvatarUrl(avatarUrl);
            typeof(UserProfile).GetProperty(nameof(UserProfile.AvatarUrl))!
                .SetValue(row, avatarUrl);

            await _db.UserProfiles.AddAsync(row, ct);
        }
        else
        {
            typeof(UserProfile).GetProperty(nameof(UserProfile.AvatarUrl))!
                .SetValue(row, avatarUrl);
            _db.UserProfiles.Update(row);
        }

        await _db.SaveChangesAsync(ct);
    }

}
