// Domain.Abstractions/Services/ISubjectReadService.cs
public interface ISubjectReadService
{
    Task<Guid> GetSelfSubjectIdAsync(Guid userId, CancellationToken ct);
}
