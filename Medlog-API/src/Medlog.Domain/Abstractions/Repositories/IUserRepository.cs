using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories;

public interface IUserRepository
{
    Task<bool> EmailExistsAsync(string email, CancellationToken ct);
    Task AddAsync(User user, CancellationToken ct);
    Task<User?> FindByEmailAsync(string email, CancellationToken ct);
}
