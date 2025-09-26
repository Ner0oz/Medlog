using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories;

public interface IUserProfileRepository
{
    Task<UserProfile> GetAsync(Guid userId, CancellationToken ct);

    
    Task AddAsync(UserProfile profile, CancellationToken ct);
}
