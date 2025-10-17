using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories;

public interface ISubjectMetricsRepository
{
    Task<SubjectMetrics?> GetAsync(Guid subjectId, CancellationToken ct);
    Task UpsertAsync(Guid subjectId, decimal? heightCm, decimal? weightKg, CancellationToken ct);
}
