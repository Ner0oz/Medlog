// Infrastructure/.../SubjectReadService.cs
using Medlog.Domain.Abstractions.Services;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

public sealed class SubjectReadService : ISubjectReadService
{
    private readonly MedlogDbContext _db;
    public SubjectReadService(MedlogDbContext db) => _db = db;

    public async Task<Guid> GetSelfSubjectIdAsync(Guid userId, CancellationToken ct)
    {
        var id = await _db.Subjects
            .AsNoTracking()
            .Where(s => s.AccountUserId == userId && s.Type == "self")
            .Select(s => s.Id)
            .FirstOrDefaultAsync(ct);

        return id; // Guid.Empty if not found
    }
}
