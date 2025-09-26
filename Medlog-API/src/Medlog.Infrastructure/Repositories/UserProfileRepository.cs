using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Repositories;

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
}
