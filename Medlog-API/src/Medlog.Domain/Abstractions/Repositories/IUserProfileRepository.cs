using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories;

public interface IUserProfileRepository
{
    Task<UserProfile> GetOrCreateAsync(Guid userId, CancellationToken ct);
    Task UpdateAsync(UserProfile profile, CancellationToken ct);
}
