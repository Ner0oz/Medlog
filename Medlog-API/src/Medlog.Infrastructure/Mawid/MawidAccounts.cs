using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Medlog.Infrastructure.Mawid;

public sealed class MawidAccounts(MedlogDbContext db)
{
    /// <summary>
    /// Finds the MedLog account of a Mawid user, and creates one the first time.
    /// Accounts are never matched by email: Mawid doesn't verify emails, so that would let anyone
    /// open another person's record by registering their address there.
    /// </summary>
    public async Task<Guid> GetOrCreateUserIdAsync(Guid mawidUserId, string? fullName, CancellationToken ct)
    {
        if (await FindAsync(mawidUserId, ct) is { } existing) return existing;

        var user = User.FromMawid(mawidUserId);
        var profile = new UserProfile(user.Id);
        var names = (fullName ?? "").Split(' ', 2, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        profile.Update(names.ElementAtOrDefault(0), names.ElementAtOrDefault(1), null, null);
        var subject = new Subject(Guid.NewGuid(), user.Id);

        db.AddRange(user, profile, subject, new SubjectAccess(user.Id, subject.Id, "editor", "self"));
        try
        {
            await db.SaveChangesAsync(ct);
            return user.Id;
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Two first requests at once: the other one created it.
            db.ChangeTracker.Clear();
            return await FindAsync(mawidUserId, ct) ?? throw new InvalidOperationException("The Mawid account could not be created.");
        }
    }

    private Task<Guid?> FindAsync(Guid mawidUserId, CancellationToken ct) =>
        db.Users.Where(u => u.MawidUserId == mawidUserId).Select(u => (Guid?)u.Id).SingleOrDefaultAsync(ct);
}
