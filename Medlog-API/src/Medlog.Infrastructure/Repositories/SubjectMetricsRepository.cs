using Medlog.Domain.Abstractions.Repositories;
using Medlog.Domain.Entities;
using Medlog.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace Medlog.Infrastructure.Repositories;

public sealed class SubjectMetricsRepository : ISubjectMetricsRepository
{
    private readonly MedlogDbContext _db;
    public SubjectMetricsRepository(MedlogDbContext db) => _db = db;

    public Task<SubjectMetrics?> GetAsync(Guid subjectId, CancellationToken ct) =>
        _db.SubjectMetrics.AsNoTracking().FirstOrDefaultAsync(x => x.SubjectId == subjectId, ct);

    public async Task UpsertAsync(Guid subjectId, decimal? heightCm, decimal? weightKg, CancellationToken ct)
    {
        var existing = await _db.SubjectMetrics.FindAsync(new object?[] { subjectId }, ct);
        if (existing is null)
        {
            _db.SubjectMetrics.Add(new SubjectMetrics
            {
                SubjectId = subjectId,
                HeightCm  = heightCm,
                WeightKg  = weightKg,
                UpdatedAt = DateTimeOffset.UtcNow
            });
        }
        else
        {
            if (heightCm is not null) existing.HeightCm = heightCm;
            if (weightKg is not null) existing.WeightKg = weightKg;
            existing.UpdatedAt = DateTimeOffset.UtcNow;
        }
        await _db.SaveChangesAsync(ct);
    }
}
