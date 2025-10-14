// Medlog.Domain/Abstractions/Repositories/IUserProfileRepository.cs
using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories;

public interface IUserProfileRepository
{
    Task<UserProfile> GetAsync(Guid userId, CancellationToken ct);
    Task AddAsync(UserProfile profile, CancellationToken ct);

    // NEW: avatar helpers
    Task<string?> GetAvatarPathByUserIdAsync(Guid userId, CancellationToken ct);
    Task SetAvatarPathByUserIdAsync(Guid userId, string path, CancellationToken ct);
    Task UpsertAvatarUrlAsync(Guid userId, string? avatarUrl, CancellationToken ct);
}
