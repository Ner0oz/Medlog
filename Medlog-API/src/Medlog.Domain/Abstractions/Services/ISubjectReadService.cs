// Domain.Abstractions/Services/ISubjectReadService.cs
public interface ISubjectReadService
{
    Task<Guid> GetSelfSubjectIdAsync(Guid userId, CancellationToken ct);
    Task<bool> CanUserAccessSubjectAsync(Guid userId, Guid subjectId, CancellationToken ct);
    Task<IReadOnlyList<Guid>> GetAccessibleSubjectIdsAsync(Guid userId, CancellationToken ct);
}
