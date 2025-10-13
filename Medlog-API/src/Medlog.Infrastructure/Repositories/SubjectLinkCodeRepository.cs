using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Repositories;

public sealed class SubjectLinkCodeRepository : ISubjectLinkCodeRepository
{
    private readonly MedlogDbContext _db;
    public SubjectLinkCodeRepository(MedlogDbContext db) => _db = db;

    public async Task<Guid> CreateAsync(Guid subjectId, byte[] codeHash, byte[] salt, DateTimeOffset expiresAt, int usesMax, CancellationToken ct)
    {
        var row = new SubjectLinkCode
        {
            Id = Guid.NewGuid(),
            SubjectId = subjectId,
            CodeHash = codeHash,
            Salt = salt,
            CreatedAt = DateTimeOffset.UtcNow,
            ExpiresAt = expiresAt,
            UsesMax = usesMax,
            UsesCount = 0,
            ConsumedAt = null
        };

        _db.SubjectLinkCodes.Add(row);
        await _db.SaveChangesAsync(ct);
        return row.Id;
    }

    public Task<SubjectLinkCode?> FindByHashAsync(byte[] codeHash, CancellationToken ct)
    {
        // IMPORTANT: no email filter; lookup by code_hash only
        return _db.SubjectLinkCodes
            .AsNoTracking()
            .Where(c => c.CodeHash == codeHash)
            .FirstOrDefaultAsync(ct);
    }

    public async Task<bool> TryConsumeAsync(Guid id, CancellationToken ct)
    {
        // Atomic update: only consume if not expired/consumed and under max
        // Use ExecuteSqlRaw to avoid race conditions.
        var sql = """
            update public.subject_link_codes
               set uses_count = uses_count + 1,
                   consumed_at = case when uses_count + 1 >= uses_max then now() else consumed_at end
             where id = {0}
               and expires_at > now()
               and (consumed_at is null)
               and uses_count < uses_max
        """;

        var affected = await _db.Database.ExecuteSqlRawAsync(sql, id, ct);
        return affected == 1;
    }

    public async Task PurgeExpiredAsync(CancellationToken ct)
    {
        // delete expired or fully consumed
        var sql = """
            delete from public.subject_link_codes
            where expires_at < now() - interval '7 days'
               or uses_count >= uses_max
        """;
        await _db.Database.ExecuteSqlRawAsync(sql, cancellationToken: ct);
    }
}
