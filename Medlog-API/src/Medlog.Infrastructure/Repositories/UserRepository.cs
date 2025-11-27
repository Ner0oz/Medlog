using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Repositories;

public sealed class UserRepository(MedlogDbContext db) : IUserRepository
{
    public Task<bool> EmailExistsAsync(string email, CancellationToken ct) =>
        db.Users.AsNoTracking().AnyAsync(
            u => u.Email.ToLower() == email.Trim().ToLower(), ct);

    public async Task AddAsync(User user, CancellationToken ct)
    {
        // no mutation here — Email has a private setter
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
    }

    public Task<User?> FindByEmailAsync(string email, CancellationToken ct) =>
        db.Users.FirstOrDefaultAsync(
            u => u.Email.ToLower() == email.Trim().ToLower(), ct);
}
