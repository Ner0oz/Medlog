namespace Medlog.Domain.Abstractions.Services;

public interface IUnitOfWork
{
    Task ExecuteInTransactionAsync(Func<CancellationToken, Task> action, CancellationToken ct = default);

    // NEW: execute raw SQL on the same DbContext/connection
    Task<int> ExecuteSqlAsync(string sql, CancellationToken ct = default, params object[] args);
}
