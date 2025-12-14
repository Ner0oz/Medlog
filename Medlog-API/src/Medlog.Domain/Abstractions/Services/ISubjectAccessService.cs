namespace Medlog.Domain.Abstractions.Services;

public interface ISubjectAccessService
{
    Task<bool> CanViewAsync(Guid subjectId, Guid userId, CancellationToken ct);
    Task<bool> CanEditAsync(Guid subjectId, Guid userId, CancellationToken ct);
}
