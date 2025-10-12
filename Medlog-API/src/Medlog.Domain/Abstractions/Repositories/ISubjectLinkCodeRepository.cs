using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories;

public interface ISubjectLinkCodeRepository
{
    Task<SubjectLinkCode?> FindValidAsync(Guid subjectId, string emailNorm, CancellationToken ct);
    Task MarkUsedAsync(Guid id, CancellationToken ct);
}
