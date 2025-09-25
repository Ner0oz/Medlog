using Medlog.Domain.Entities;

namespace Medlog.Domain.Abstractions.Repositories
{
    public interface IVitalRepository
    {
        Task<Vital> AddAsync(Vital vital, CancellationToken ct = default);
        Task<Vital?> GetByIdAsync(Guid id, CancellationToken ct = default);
        Task<IEnumerable<Vital>> GetBySubjectAsync(Guid subjectId, CancellationToken ct = default);
    }
}
