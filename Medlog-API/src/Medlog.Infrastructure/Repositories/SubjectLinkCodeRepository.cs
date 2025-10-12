using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Repositories;

public sealed class SubjectLinkCodeRepository : ISubjectLinkCodeRepository
{
    private readonly MedlogDbContext _db;
    public SubjectLinkCodeRepository(MedlogDbContext db) => _db = db;

    public async Task<SubjectLinkCode?> FindValidAsync(Guid subjectId, string emailNorm, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;

        // allow wildcard "*" or exact email match
        return await _db.SubjectLinkCodes
            .Where(c => c.SubjectId == subjectId
                        && c.UsedAt == null
                        && c.ExpiresAt > now
                        && (c.EmailNorm == "*" || c.EmailNorm == emailNorm))
            .OrderByDescending(c => c.CreatedAt)
            .FirstOrDefaultAsync(ct);
    }

    public async Task MarkUsedAsync(Guid id, CancellationToken ct)
    {
        var row = await _db.SubjectLinkCodes.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (row is null) return;
        row.UsedAt = DateTimeOffset.UtcNow;
        await _db.SaveChangesAsync(ct);
    }
}
