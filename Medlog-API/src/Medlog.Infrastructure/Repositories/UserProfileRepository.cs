using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;

namespace Medlog.Infrastructure.Repositories;

public sealed class UserProfileRepository(MedlogDbContext db) : IUserProfileRepository
{
    public async Task<UserProfile> GetOrCreateAsync(Guid userId, CancellationToken ct)
    {
        var p = await db.UserProfiles.FindAsync([userId], ct);
        if (p is not null) return p;
        p = new UserProfile(userId);
        db.UserProfiles.Add(p);
        await db.SaveChangesAsync(ct);
        return p;
    }

    public async Task UpdateAsync(UserProfile profile, CancellationToken ct)
    {
        db.UserProfiles.Update(profile);
        await db.SaveChangesAsync(ct);
    }
}
