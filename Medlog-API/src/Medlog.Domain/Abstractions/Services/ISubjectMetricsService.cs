using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Services;

public interface ISubjectMetricsService
{
    // Domain layer returns domain entity (or null)
    Task<SubjectMetrics?> GetAsync(Guid subjectId, CancellationToken ct);

    // Upsert via primitives; return the updated domain entity
    Task<SubjectMetrics> UpsertAsync(Guid subjectId, decimal? heightCm, decimal? weightKg, CancellationToken ct);
}
