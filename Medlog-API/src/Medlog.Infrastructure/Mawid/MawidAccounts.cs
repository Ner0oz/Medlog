using Medlog.Domain.Entities;
using Medlog.Infrastructure.Demo;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Medlog.Infrastructure.Mawid;

public sealed class MawidAccounts(MedlogDbContext db, SampleRecord samples)
{
    /// <summary>
    /// Finds the MedLog account of a Mawid user, and creates one the first time.
    /// Accounts are never matched by email: Mawid doesn't verify emails, so that would let anyone
    /// open another person's record by registering their address there.
    /// </summary>
    /// <param name="demoExpiresAt">Set for a demo visitor, whose record starts with sample data.</param>
    public async Task<Guid> GetOrCreateUserIdAsync(
        Guid mawidUserId, string? fullName, DateTimeOffset? demoExpiresAt, CancellationToken ct)
    {
        if (await FindAsync(mawidUserId, ct) is { } existing) return existing;

        var user = User.FromMawid(mawidUserId, demoExpiresAt);
        var profile = new UserProfile(user.Id);
        var names = (fullName ?? "").Split(' ', 2, StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        profile.Update(names.ElementAtOrDefault(0), names.ElementAtOrDefault(1), null, null);
        var subject = new Subject(Guid.NewGuid(), user.Id);

        db.AddRange(user, profile, subject, new SubjectAccess(user.Id, subject.Id, "editor", "self"));
        // The sample data is part of the same transaction, so nobody sees a half-filled record.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            await db.SaveChangesAsync(ct);
            if (demoExpiresAt is not null) await samples.AddAsync(subject.Id, ct);
            await transaction.CommitAsync(ct);
            return user.Id;
        }
        catch (DbUpdateException e) when (e.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            // Two first requests at once: the other one created it.
            await transaction.RollbackAsync(ct);
            db.ChangeTracker.Clear();
            return await FindAsync(mawidUserId, ct) ?? throw new InvalidOperationException("The Mawid account could not be created.");
        }
    }

    private Task<Guid?> FindAsync(Guid mawidUserId, CancellationToken ct) =>
        db.Users.Where(u => u.MawidUserId == mawidUserId).Select(u => (Guid?)u.Id).SingleOrDefaultAsync(ct);
}
