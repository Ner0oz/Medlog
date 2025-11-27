using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories;

public interface ISubjectLinkCodeRepository
{
    Task<Guid> CreateAsync(Guid subjectId, byte[] codeHash, byte[] salt, DateTimeOffset expiresAt, int usesMax, CancellationToken ct);
    Task<SubjectLinkCode?> FindByHashAsync(byte[] codeHash, CancellationToken ct);

    /// <summary>
    /// Atomically increments uses_count if not expired/consumed and sets consumed_at when reaching uses_max.
    /// Returns true if the row was consumed (i.e., update succeeded).
    /// </summary>
    Task<bool> TryConsumeAsync(Guid id, CancellationToken ct);

    Task PurgeExpiredAsync(CancellationToken ct);
}
